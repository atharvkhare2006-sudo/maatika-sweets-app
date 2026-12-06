package com.maatika.app.service;

import com.maatika.app.dto.Dtos.*;
import com.maatika.app.entity.*;
import com.maatika.app.exception.ApiException;
import com.maatika.app.repository.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;

@Service
public class OrderService {

    private static final BigDecimal FREE_DELIVERY_THRESHOLD = new BigDecimal("499.00");
    private static final BigDecimal STANDARD_DELIVERY_FEE = new BigDecimal("30.00");
    private static final BigDecimal GST_RATE = new BigDecimal("0.05");
    private static final DateTimeFormatter ORDER_DATE_FMT = DateTimeFormatter.ofPattern("yyyyMMdd");

    private final OrderRepository orderRepository;
    private final CartItemRepository cartItemRepository;
    private final ProductRepository productRepository;
    private final OfferRepository offerRepository;
    private final String upiVpa;
    private final String merchantName;

    public OrderService(
            OrderRepository orderRepository,
            CartItemRepository cartItemRepository,
            ProductRepository productRepository,
            OfferRepository offerRepository,
            @Value("${app.upi.vpa:9238393961@fam}") String upiVpa,
            @Value("${app.upi.merchant-name:Maati Ka Sweets and Snacks}") String merchantName
    ) {
        this.orderRepository = orderRepository;
        this.cartItemRepository = cartItemRepository;
        this.productRepository = productRepository;
        this.offerRepository = offerRepository;
        this.upiVpa = upiVpa;
        this.merchantName = merchantName;
    }

    @Transactional
    public OrderDto placeOrder(User user, CheckoutRequest req) {
        Map<Long, Integer> requestedQuantities = resolveOrderQuantities(user, req);
        if (requestedQuantities.isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Your cart is empty");
        }

        Order order = new Order();
        order.setUser(user);
        order.setCustomerName(req.customerName().trim());
        order.setCustomerPhone(req.customerPhone().trim());
        order.setDeliveryAddress(req.deliveryAddress().trim());
        order.setOrderType(req.orderType() != null ? req.orderType() : Order.OrderType.RETAIL);
        Order.PaymentMethod paymentMethod = req.paymentMethod() != null ? req.paymentMethod() : Order.PaymentMethod.UPI_QR;
        order.setPaymentMethod(paymentMethod);
        order.setPaymentStatus(
                paymentMethod == Order.PaymentMethod.COD
                        ? Order.PaymentStatus.COD_PENDING
                        : Order.PaymentStatus.PENDING_UPI
        );
        order.setEtaMinutes(40);
        order.setNotes(req.notes() != null ? req.notes().trim() : null);

        BigDecimal subtotal = BigDecimal.ZERO;
        for (Map.Entry<Long, Integer> entry : requestedQuantities.entrySet()) {
            Product product = productRepository.findById(entry.getKey())
                    .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Product unavailable"));
            int qty = entry.getValue();
            if (!product.isAvailable() || product.getStockPacks() < qty) {
                throw new ApiException(
                        HttpStatus.BAD_REQUEST,
                        "Insufficient stock for " + product.getName() + " (" + product.getStockPacks() + " left)"
                );
            }

            product.setStockPacks(product.getStockPacks() - qty);
            productRepository.save(product);

            BigDecimal lineTotal = product.getPrice()
                    .multiply(BigDecimal.valueOf(qty))
                    .setScale(2, RoundingMode.HALF_UP);
            subtotal = subtotal.add(lineTotal);

            OrderItem item = new OrderItem();
            item.setProduct(product);
            item.setProductName(product.getName());
            item.setWeightLabel(product.getWeightLabel());
            item.setBatchCode(product.getBatchCode());
            item.setUnitPrice(product.getPrice());
            item.setQuantity(qty);
            item.setLineTotal(lineTotal);
            order.addItem(item);
        }

        if (subtotal.compareTo(new BigDecimal("1500.00")) >= 0) {
            order.setOrderType(Order.OrderType.BULK_OFFICE);
        }
        DiscountResult discount = calculateBestDiscount(user, subtotal, order.getOrderType(), req.promoCode());
        BigDecimal discountedSubtotal = subtotal.subtract(discount.amount()).max(BigDecimal.ZERO);
        BigDecimal gstAmount = discountedSubtotal.multiply(GST_RATE).setScale(2, RoundingMode.HALF_UP);
        BigDecimal deliveryFee = discountedSubtotal.compareTo(FREE_DELIVERY_THRESHOLD) >= 0
                ? BigDecimal.ZERO
                : STANDARD_DELIVERY_FEE;
        BigDecimal grandTotal = discountedSubtotal
                .add(gstAmount)
                .add(deliveryFee)
                .setScale(2, RoundingMode.HALF_UP);

        String orderNumber = generateOrderNumber();
        order.setOrderNumber(orderNumber);
        order.setSubtotal(subtotal.setScale(2, RoundingMode.HALF_UP));
        order.setDiscountAmount(discount.amount());
        order.setDiscountLabel(discount.label());
        order.setDeliveryFee(deliveryFee.setScale(2, RoundingMode.HALF_UP));
        order.setGstAmount(gstAmount);
        order.setTotalAmount(grandTotal);
        order.setUpiUri(buildUpiUri(grandTotal, orderNumber));

        Order saved = orderRepository.save(order);
        cartItemRepository.deleteByUserId(user.getId());
        return toDto(saved);
    }

    @Transactional(readOnly = true)
    public List<OrderDto> getUserOrders(User user) {
        return orderRepository.findByUserIdOrderByCreatedAtDesc(user.getId())
                .stream()
                .map(this::toDto)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<OrderDto> getAllOrdersAdmin() {
        return orderRepository.findAllByOrderByCreatedAtDesc()
                .stream()
                .map(this::toDto)
                .toList();
    }

    @Transactional
    public OrderDto confirmUpiPayment(User user, Long orderId, String upiReference) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Order not found"));
        if (!order.getUser().getId().equals(user.getId()) && user.getRole() != User.Role.ADMIN) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Not allowed to update this order");
        }
        order.setUpiReference(upiReference.trim());
        order.setPaymentStatus(Order.PaymentStatus.PAID_VERIFIED);
        return toDto(orderRepository.save(order));
    }

    @Transactional
    public OrderDto submitFeedback(User user, Long orderId, FeedbackRequest req) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Order not found"));
        if (!order.getUser().getId().equals(user.getId()) && user.getRole() != User.Role.ADMIN) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Not allowed to review this order");
        }
        order.setFeedbackRating(req.rating());
        order.setFeedbackComment(req.comment().trim());
        return toDto(orderRepository.save(order));
    }

    @Transactional
    public OrderDto updateOrderStatusAdmin(Long orderId, OrderStatusUpdateRequest req) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Order not found"));
        order.setOrderStatus(req.orderStatus());
        if (req.paymentStatus() != null) {
            order.setPaymentStatus(req.paymentStatus());
        } else if (req.orderStatus() == Order.OrderStatus.DELIVERED) {
            order.setPaymentStatus(Order.PaymentStatus.PAID_VERIFIED);
        }
        if (req.deliveryBoyName() != null && !req.deliveryBoyName().isBlank()) {
            order.setDeliveryBoyName(req.deliveryBoyName().trim());
        } else if (req.orderStatus() == Order.OrderStatus.OUT_FOR_DELIVERY
                && (order.getDeliveryBoyName() == null || order.getDeliveryBoyName().isBlank())) {
            order.setDeliveryBoyName("Rohan Deshmukh");
            order.setDeliveryBoyPhone("+91 98260 44110");
        }
        if (req.deliveryBoyPhone() != null && !req.deliveryBoyPhone().isBlank()) {
            order.setDeliveryBoyPhone(req.deliveryBoyPhone().trim());
        }
        if (req.etaMinutes() != null) {
            order.setEtaMinutes(req.etaMinutes());
        } else {
            order.setEtaMinutes(switch (req.orderStatus()) {
                case PLACED -> 40;
                case PREPARING -> 30;
                case PACKED -> 22;
                case OUT_FOR_DELIVERY -> 15;
                case DELIVERED, CANCELLED -> 0;
            });
        }
        return toDto(orderRepository.save(order));
    }

    public String buildUpiUri(BigDecimal amount, String orderNumber) {
        String encodedVpa = URLEncoder.encode(upiVpa, StandardCharsets.UTF_8);
        String encodedMerchant = URLEncoder.encode(merchantName, StandardCharsets.UTF_8);
        String encodedNote = URLEncoder.encode("Order " + orderNumber, StandardCharsets.UTF_8);
        return "upi://pay?pa=" + encodedVpa
                + "&pn=" + encodedMerchant
                + "&am=" + amount.setScale(2, RoundingMode.HALF_UP).toPlainString()
                + "&cu=INR&tn=" + encodedNote;
    }

    private Map<Long, Integer> resolveOrderQuantities(User user, CheckoutRequest req) {
        Map<Long, Integer> map = new LinkedHashMap<>();
        List<CartItem> dbCart = cartItemRepository.findByUserIdOrderByIdAsc(user.getId());
        if (!dbCart.isEmpty()) {
            for (CartItem ci : dbCart) {
                map.merge(ci.getProduct().getId(), ci.getQuantity(), Integer::sum);
            }
            return map;
        }
        if (req.items() != null) {
            for (CheckoutItemRequest item : req.items()) {
                map.merge(item.productId(), item.quantity(), Integer::sum);
            }
        }
        return map;
    }

    private DiscountResult calculateBestDiscount(
            User user,
            BigDecimal subtotal,
            Order.OrderType orderType,
            String promoCode
    ) {
        BigDecimal bestAmount = BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        String bestLabel = null;

        long priorOrders = orderRepository.countByUserIdAndOrderStatusNot(
                user.getId(), Order.OrderStatus.CANCELLED);
        if ((priorOrders + 1) % 3 == 0) {
            BigDecimal loyaltyDiscount = subtotal.multiply(new BigDecimal("0.10"))
                    .setScale(2, RoundingMode.HALF_UP);
            bestAmount = loyaltyDiscount;
            bestLabel = "3rd Order Loyalty (10% OFF)";
        }

        if (subtotal.compareTo(new BigDecimal("1500.00")) >= 0) {
            BigDecimal bulkDiscount = subtotal.multiply(new BigDecimal("0.12"))
                    .setScale(2, RoundingMode.HALF_UP);
            if (bulkDiscount.compareTo(bestAmount) > 0) {
                bestAmount = bulkDiscount;
                bestLabel = "Bulk Order Offer (12% OFF)";
            }
        }

        if (promoCode != null && !promoCode.isBlank()) {
            Offer offer = offerRepository.findByCodeIgnoreCaseAndActiveTrue(promoCode.trim())
                    .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "Promo code invalid or inactive"));
            if (subtotal.compareTo(offer.getMinOrderAmount()) < 0) {
                throw new ApiException(
                        HttpStatus.BAD_REQUEST,
                        "Minimum order Rs. " + offer.getMinOrderAmount().toPlainString() + " required for " + offer.getCode()
                );
            }
            if (offer.getOfferType() == Offer.OfferType.THIRD_ORDER_LOYALTY && (priorOrders + 1) % 3 != 0) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "THIRD10 applies automatically on every 3rd order");
            }
            BigDecimal promoDiscount = subtotal
                    .multiply(BigDecimal.valueOf(offer.getDiscountPercent()))
                    .divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);
            if (promoDiscount.compareTo(bestAmount) > 0) {
                bestAmount = promoDiscount;
                bestLabel = offer.getCode() + " (" + offer.getDiscountPercent() + "% OFF)";
            }
        }

        return new DiscountResult(bestAmount, bestLabel);
    }

    private String generateOrderNumber() {
        String datePart = LocalDateTime.now().format(ORDER_DATE_FMT);
        int rand = 1000 + new Random().nextInt(9000);
        return "MK-" + datePart + "-" + rand;
    }

    private OrderDto toDto(Order order) {
        List<OrderItemDto> itemDtos = order.getItems().stream()
                .map(i -> new OrderItemDto(
                        i.getId(),
                        i.getProduct().getId(),
                        i.getProductName(),
                        i.getWeightLabel(),
                        i.getBatchCode(),
                        i.getUnitPrice(),
                        i.getQuantity(),
                        i.getLineTotal()
                ))
                .toList();

        return new OrderDto(
                order.getId(),
                order.getOrderNumber(),
                order.getUser().getId(),
                order.getCustomerName(),
                order.getCustomerPhone(),
                order.getDeliveryAddress(),
                order.getOrderType(),
                order.getSubtotal(),
                order.getDiscountAmount(),
                order.getDiscountLabel(),
                order.getDeliveryFee(),
                order.getGstAmount(),
                order.getTotalAmount(),
                order.getPaymentMethod(),
                order.getPaymentStatus(),
                order.getUpiUri(),
                order.getUpiReference(),
                order.getOrderStatus(),
                order.getDeliveryBoyName(),
                order.getDeliveryBoyPhone(),
                order.getEtaMinutes(),
                order.getFeedbackRating(),
                order.getFeedbackComment(),
                order.getNotes(),
                order.getCreatedAt(),
                itemDtos
        );
    }

    private record DiscountResult(BigDecimal amount, String label) {}
}
