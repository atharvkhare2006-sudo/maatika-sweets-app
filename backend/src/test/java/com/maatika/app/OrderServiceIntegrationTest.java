package com.maatika.app;

import com.maatika.app.dto.Dtos.*;
import com.maatika.app.entity.Order;
import com.maatika.app.entity.Product;
import com.maatika.app.entity.User;
import com.maatika.app.repository.ProductRepository;
import com.maatika.app.repository.UserRepository;
import com.maatika.app.service.AnalyticsService;
import com.maatika.app.service.AuthService;
import com.maatika.app.service.CatalogService;
import com.maatika.app.service.OrderService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@ActiveProfiles("test")
@Transactional
class OrderServiceIntegrationTest {

    @Autowired
    private AuthService authService;

    @Autowired
    private OrderService orderService;

    @Autowired
    private CatalogService catalogService;

    @Autowired
    private AnalyticsService analyticsService;

    @Autowired
    private ProductRepository productRepository;

    @Autowired
    private UserRepository userRepository;

    @Test
    void thirdOrderReceivesAutomaticTenPercentDiscountAndDynamicUpiAmount() {
        AuthResponse registered = authService.register(new RegisterRequest(
                "Test Buyer",
                "buyer@example.com",
                "9876543210",
                "StrongPass123",
                "Indore"
        ));
        User user = userRepository.findById(registered.user().id()).orElseThrow();
        Product puranPoli = productRepository.findBySlug("puran-poli").orElseThrow();

        for (int i = 0; i < 2; i++) {
            OrderDto placed = orderService.placeOrder(user, new CheckoutRequest(
                    "Test Buyer", "9876543210", "Indore",
                    Order.OrderType.RETAIL, Order.PaymentMethod.UPI_QR, null, null,
                    List.of(new CheckoutItemRequest(puranPoli.getId(), 2))
            ));
            assertEquals(new BigDecimal("0.00"), placed.discountAmount());
            assertEquals(new BigDecimal("25.00"), placed.gstAmount());
            assertTrue(placed.upiUri().contains("am=525.00"));
            assertTrue(placed.upiUri().contains("9238393961%40fam"));
        }

        OrderDto third = orderService.placeOrder(user, new CheckoutRequest(
                "Test Buyer", "9876543210", "Indore",
                Order.OrderType.RETAIL, Order.PaymentMethod.UPI_QR, null, null,
                List.of(new CheckoutItemRequest(puranPoli.getId(), 2))
        ));
        assertEquals(new BigDecimal("50.00"), third.discountAmount());
        assertEquals(new BigDecimal("22.50"), third.gstAmount());
        assertEquals(new BigDecimal("502.50"), third.totalAmount());
        assertTrue(third.upiUri().contains("am=502.50"));
        assertEquals("3rd Order Loyalty (10% OFF)", third.discountLabel());
    }

    @Test
    void autoBatchCodeSafeDeleteAndAnalyticsWorkCleanly() {
        Product created = catalogService.createProduct(new ProductRequest(
                null,
                "Besan Ladoo",
                Product.Category.SWEETS,
                "Festive Classic",
                "Pure ghee roasted besan ladoos.",
                "250g Sealed",
                new BigDecimal("280.00"),
                Product.DeliveryMode.COURIER_READY,
                "20-day Shelf Life",
                "",
                "Sealed Kitchen Pack",
                "/images/gift-box.jpg",
                true,
                true,
                25
        ));
        assertNotNull(created.getBatchCode());
        assertTrue(created.getBatchCode().startsWith("MK-BE-"));

        User buyer = userRepository.findByEmailIgnoreCase("guest@maatika.in").orElseThrow();
        OrderDto placed = orderService.placeOrder(buyer, new CheckoutRequest(
                "Aarav Joshi", "9826012345", "Indore",
                Order.OrderType.RETAIL, Order.PaymentMethod.UPI_QR, null, null,
                List.of(new CheckoutItemRequest(created.getId(), 1))
        ));

        OrderDto dispatched = orderService.updateOrderStatusAdmin(
                placed.id(),
                new OrderStatusUpdateRequest(Order.OrderStatus.OUT_FOR_DELIVERY, null, null, null, null)
        );
        assertEquals("Rohan Deshmukh", dispatched.deliveryBoyName());
        assertEquals(15, dispatched.etaMinutes());

        OrderDto delivered = orderService.updateOrderStatusAdmin(
                placed.id(),
                new OrderStatusUpdateRequest(Order.OrderStatus.DELIVERED, null, null, null, null)
        );
        assertEquals(Order.PaymentStatus.PAID_VERIFIED, delivered.paymentStatus());

        OrderDto autoBulk = orderService.placeOrder(buyer, new CheckoutRequest(
                "Aarav Joshi", "9826012345", "Indore",
                Order.OrderType.RETAIL, Order.PaymentMethod.COD, null, null,
                List.of(new CheckoutItemRequest(created.getId(), 6))
        ));
        assertEquals(Order.OrderType.BULK_OFFICE, autoBulk.orderType());
        assertEquals("Bulk Order Offer (12% OFF)", autoBulk.discountLabel());

        orderService.submitFeedback(buyer, placed.id(), new FeedbackRequest(5, "Super fresh and tasty!"));

        // Safe delete archives ordered item instead of throwing FK error
        catalogService.deleteProduct(created.getId());
        Product archived = productRepository.findById(created.getId()).orElseThrow();
        assertFalse(archived.isAvailable());

        AdminAnalyticsDto analytics = analyticsService.getAdminAnalytics();
        assertTrue(analytics.totalOrders() >= 1);
        assertTrue(analytics.positiveReviews() >= 1);
    }
}
