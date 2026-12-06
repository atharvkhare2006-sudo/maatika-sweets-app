package com.maatika.app;

import com.maatika.app.dto.Dtos.*;
import com.maatika.app.entity.Order;
import com.maatika.app.entity.Product;
import com.maatika.app.entity.User;
import com.maatika.app.repository.ProductRepository;
import com.maatika.app.repository.UserRepository;
import com.maatika.app.service.AuthService;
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

        // Orders 1 & 2 (each 2 packs = Rs. 500 -> free delivery)
        for (int i = 0; i < 2; i++) {
            OrderDto placed = orderService.placeOrder(user, new CheckoutRequest(
                    "Test Buyer", "9876543210", "Indore",
                    Order.OrderType.RETAIL, Order.PaymentMethod.UPI_QR, null, null,
                    List.of(new CheckoutItemRequest(puranPoli.getId(), 2))
            ));
            assertEquals(new BigDecimal("0.00"), placed.discountAmount());
            assertTrue(placed.upiUri().contains("am=500.00"));
            assertTrue(placed.upiUri().contains("9238393961%40fam"));
        }

        // Order 3 automatically receives 10% loyalty discount (500 - 50 = 450, +30 delivery = 480)
        OrderDto third = orderService.placeOrder(user, new CheckoutRequest(
                "Test Buyer", "9876543210", "Indore",
                Order.OrderType.RETAIL, Order.PaymentMethod.UPI_QR, null, null,
                List.of(new CheckoutItemRequest(puranPoli.getId(), 2))
        ));
        assertEquals(new BigDecimal("50.00"), third.discountAmount());
        assertEquals(new BigDecimal("480.00"), third.totalAmount());
        assertTrue(third.upiUri().contains("am=480.00"));
        assertEquals("3rd Order Loyalty (10% OFF)", third.discountLabel());
    }
}
