package com.maatika.app.controller;

import com.maatika.app.dto.Dtos.*;
import com.maatika.app.entity.User;
import com.maatika.app.service.AuthService;
import com.maatika.app.service.OrderService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/orders")
public class OrderController {

    private final OrderService orderService;
    private final AuthService authService;

    public OrderController(OrderService orderService, AuthService authService) {
        this.orderService = orderService;
        this.authService = authService;
    }

    @GetMapping
    public List<OrderDto> myOrders(Authentication auth) {
        User user = authService.getByEmail(auth.getName());
        return orderService.getUserOrders(user);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public OrderDto placeOrder(Authentication auth, @Valid @RequestBody CheckoutRequest request) {
        User user = authService.getByEmail(auth.getName());
        return orderService.placeOrder(user, request);
    }

    @PostMapping("/{orderId}/upi-confirm")
    public OrderDto confirmUpi(
            Authentication auth,
            @PathVariable Long orderId,
            @Valid @RequestBody UpiConfirmRequest request
    ) {
        User user = authService.getByEmail(auth.getName());
        return orderService.confirmUpiPayment(user, orderId, request.upiReference());
    }

    @PostMapping("/{orderId}/feedback")
    public OrderDto submitFeedback(
            Authentication auth,
            @PathVariable Long orderId,
            @Valid @RequestBody FeedbackRequest request
    ) {
        User user = authService.getByEmail(auth.getName());
        return orderService.submitFeedback(user, orderId, request);
    }
}
