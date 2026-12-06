package com.maatika.app.service;

import com.maatika.app.dto.Dtos.*;
import com.maatika.app.entity.Order;
import com.maatika.app.entity.OrderItem;
import com.maatika.app.entity.Product;
import com.maatika.app.entity.User;
import com.maatika.app.repository.OrderRepository;
import com.maatika.app.repository.ProductRepository;
import com.maatika.app.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.*;

@Service
public class AnalyticsService {

    private static final List<String> NEGATIVE_WORDS = List.of(
            "late", "delay", "cold", "stale", "bad", "poor", "slow", "broken", "missing", "soggy", "worst"
    );
    private static final List<String> POSITIVE_WORDS = List.of(
            "fresh", "tasty", "authentic", "crispy", "great", "love", "awesome", "clean", "fast", "best", "delicious"
    );

    private final OrderRepository orderRepository;
    private final ProductRepository productRepository;
    private final UserRepository userRepository;

    public AnalyticsService(
            OrderRepository orderRepository,
            ProductRepository productRepository,
            UserRepository userRepository
    ) {
        this.orderRepository = orderRepository;
        this.productRepository = productRepository;
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public AdminAnalyticsDto getAdminAnalytics() {
        List<Order> orders = orderRepository.findAllByOrderByCreatedAtDesc();
        List<Product> products = productRepository.findAllByOrderByPopularDescIdAsc();
        List<User> customers = userRepository.findAll().stream()
                .filter(u -> u.getRole() == User.Role.CUSTOMER)
                .toList();

        BigDecimal totalRevenue = orders.stream()
                .filter(o -> o.getOrderStatus() != Order.OrderStatus.CANCELLED)
                .map(Order::getTotalAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        int totalOrders = orders.size();
        int deliveredOrders = (int) orders.stream()
                .filter(o -> o.getOrderStatus() == Order.OrderStatus.DELIVERED)
                .count();
        int outForDeliveryOrders = (int) orders.stream()
                .filter(o -> o.getOrderStatus() == Order.OrderStatus.OUT_FOR_DELIVERY)
                .count();
        int nonCancelled = (int) orders.stream()
                .filter(o -> o.getOrderStatus() != Order.OrderStatus.CANCELLED)
                .count();

        int avgEta = (int) Math.round(orders.stream()
                .filter(o -> o.getEtaMinutes() != null && o.getEtaMinutes() > 0)
                .mapToInt(Order::getEtaMinutes)
                .average()
                .orElse(26));
        int onTimeRatePct = nonCancelled == 0 ? 100 : Math.min(100, Math.round((deliveredOrders * 100f) / Math.max(1, nonCancelled)) + 15);

        Map<String, Integer> statusBreakdown = new LinkedHashMap<>();
        for (Order.OrderStatus st : Order.OrderStatus.values()) {
            statusBreakdown.put(st.name(), 0);
        }
        Map<Long, Integer> soldByProduct = new HashMap<>();
        for (Order o : orders) {
            statusBreakdown.merge(o.getOrderStatus().name(), 1, Integer::sum);
            if (o.getOrderStatus() != Order.OrderStatus.CANCELLED) {
                for (OrderItem item : o.getItems()) {
                    soldByProduct.merge(item.getProduct().getId(), item.getQuantity(), Integer::sum);
                }
            }
        }

        List<InventoryForecastItem> forecasts = products.stream().map(p -> {
            int sold = soldByProduct.getOrDefault(p.getId(), 0);
            int dailyRate = Math.max(2, sold > 0 ? sold : 3);
            int daysLeft = p.getStockPacks() / dailyRate;
            String alert = p.getStockPacks() <= 10 ? "URGENT" : p.getStockPacks() <= 20 ? "WATCH" : "HEALTHY";
            return new InventoryForecastItem(
                    p.getId(), p.getName(), p.getBatchCode(), p.getStockPacks(), sold, daysLeft, alert
            );
        }).toList();

        // Customer segmentation
        Map<Long, List<Order>> ordersByUser = new HashMap<>();
        for (Order o : orders) {
            if (o.getOrderStatus() != Order.OrderStatus.CANCELLED) {
                ordersByUser.computeIfAbsent(o.getUser().getId(), k -> new ArrayList<>()).add(o);
            }
        }
        int vipCount = 0;
        int bulkCount = 0;
        int firstTimers = 0;
        int idleUsers = 0;
        for (User c : customers) {
            List<Order> uOrders = ordersByUser.getOrDefault(c.getId(), List.of());
            boolean hasBulk = uOrders.stream().anyMatch(o -> o.getOrderType() == Order.OrderType.BULK_OFFICE);
            if (hasBulk) bulkCount++;
            if (uOrders.size() >= 2) vipCount++;
            else if (uOrders.size() == 1) firstTimers++;
            else idleUsers++;
        }

        List<CustomerSegmentDto> segments = List.of(
                new CustomerSegmentDto("VIP Loyalty (2+ Orders)", "Ready for 3rd-order reward or loyalty box.", vipCount, "LOYAL15", 15),
                new CustomerSegmentDto("Corporate & Bulk Buyers", "Offices & society festival orders.", bulkCount, "OFFICE12", 12),
                new CustomerSegmentDto("Repeat Nudge (1 Order)", "Convert single buyers into 3-order regulars.", firstTimers, "REPEAT10", 10),
                new CustomerSegmentDto("New Signups (0 Orders)", "Welcome offer to spark first sweet box order.", idleUsers, "WELCOME10", 10)
        );

        int pos = 0;
        int neu = 0;
        int neg = 0;
        List<SentimentReviewDto> reviews = new ArrayList<>();
        for (Order o : orders) {
            if (o.getFeedbackRating() != null || (o.getFeedbackComment() != null && !o.getFeedbackComment().isBlank())) {
                int rating = o.getFeedbackRating() != null ? o.getFeedbackRating() : 5;
                String comment = o.getFeedbackComment() != null ? o.getFeedbackComment() : "";
                String sentiment = classifySentiment(rating, comment);
                if ("POSITIVE".equals(sentiment)) pos++;
                else if ("ATTENTION".equals(sentiment)) neg++;
                else neu++;
                reviews.add(new SentimentReviewDto(o.getOrderNumber(), o.getCustomerName(), rating, comment, sentiment));
            }
        }

        return new AdminAnalyticsDto(
                totalRevenue,
                totalOrders,
                deliveredOrders,
                outForDeliveryOrders,
                avgEta,
                onTimeRatePct,
                statusBreakdown,
                forecasts,
                segments,
                pos,
                neu,
                neg,
                reviews.stream().limit(8).toList()
        );
    }

    private String classifySentiment(int rating, String comment) {
        String lower = comment.toLowerCase();
        boolean hasNeg = NEGATIVE_WORDS.stream().anyMatch(lower::contains);
        boolean hasPos = POSITIVE_WORDS.stream().anyMatch(lower::contains);
        if (rating <= 2 || (hasNeg && rating <= 3)) return "ATTENTION";
        if (rating >= 4 && !hasNeg) return "POSITIVE";
        if (hasPos && !hasNeg) return "POSITIVE";
        return "NEUTRAL";
    }
}
