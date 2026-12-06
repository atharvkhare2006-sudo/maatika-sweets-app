package com.maatika.app.dto;

import com.maatika.app.entity.Offer;
import com.maatika.app.entity.Order;
import com.maatika.app.entity.Product;
import com.maatika.app.entity.User;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public final class Dtos {

    private Dtos() {}

    public record LoginRequest(
            @NotBlank(message = "Email is required") @Email(message = "Valid email required") String email,
            @NotBlank(message = "Password is required") String password
    ) {}

    public record RegisterRequest(
            @NotBlank(message = "Full name is required") @Size(max = 120) String fullName,
            @NotBlank(message = "Email is required") @Email(message = "Valid email required") String email,
            @NotBlank(message = "Phone is required") @Size(min = 10, max = 20) String phone,
            @NotBlank(message = "Password is required") @Size(min = 6, max = 100) String password,
            @Size(max = 255) String defaultAddress
    ) {}

    public record UserDto(
            Long id,
            String fullName,
            String email,
            String phone,
            User.Role role,
            String defaultAddress,
            long completedOrderCount
    ) {}

    public record AuthResponse(String token, UserDto user) {}

    public record ProductRequest(
            @NotBlank @Size(max = 100) String slug,
            @NotBlank @Size(max = 140) String name,
            @NotNull Product.Category category,
            @NotBlank @Size(max = 100) String festivalTag,
            @NotBlank @Size(max = 400) String description,
            @NotBlank @Size(max = 50) String weightLabel,
            @NotNull @DecimalMin(value = "1.00") BigDecimal price,
            @NotNull Product.DeliveryMode deliveryMode,
            @NotBlank @Size(max = 40) String prepTimeLabel,
            @NotBlank @Size(max = 40) String batchCode,
            @Size(max = 60) String fssaiBadge,
            @NotBlank @Size(max = 255) String imageUrl,
            boolean popular,
            boolean available,
            @Min(0) int stockPacks
    ) {}

    public record OfferRequest(
            @NotBlank @Size(max = 40) String code,
            @NotBlank @Size(max = 140) String title,
            @NotBlank @Size(max = 255) String subtitle,
            @NotBlank @Size(max = 60) String badgeText,
            @Min(0) @Max(80) int discountPercent,
            @NotNull @DecimalMin("0.00") BigDecimal minOrderAmount,
            @NotNull Offer.OfferType offerType,
            boolean active
    ) {}

    public record CartItemRequest(
            @NotNull Long productId,
            @Min(1) @Max(100) int quantity
    ) {}

    public record CartUpdateRequest(
            @Min(0) @Max(100) int quantity
    ) {}

    public record CartItemDto(
            Long id,
            Product product,
            int quantity,
            BigDecimal lineTotal
    ) {}

    public record CartSummaryDto(
            List<CartItemDto> items,
            BigDecimal subtotal,
            int totalUnits
    ) {}

    public record CheckoutItemRequest(
            @NotNull Long productId,
            @Min(1) @Max(200) int quantity
    ) {}

    public record CheckoutRequest(
            @NotBlank @Size(max = 120) String customerName,
            @NotBlank @Size(max = 20) String customerPhone,
            @NotBlank @Size(max = 255) String deliveryAddress,
            Order.OrderType orderType,
            Order.PaymentMethod paymentMethod,
            String promoCode,
            String notes,
            List<CheckoutItemRequest> items
    ) {}

    public record UpiConfirmRequest(
            @NotBlank @Size(min = 4, max = 120) String upiReference
    ) {}

    public record OrderStatusUpdateRequest(
            @NotNull Order.OrderStatus orderStatus,
            Order.PaymentStatus paymentStatus
    ) {}

    public record OrderItemDto(
            Long id,
            Long productId,
            String productName,
            String weightLabel,
            String batchCode,
            BigDecimal unitPrice,
            int quantity,
            BigDecimal lineTotal
    ) {}

    public record OrderDto(
            Long id,
            String orderNumber,
            Long userId,
            String customerName,
            String customerPhone,
            String deliveryAddress,
            Order.OrderType orderType,
            BigDecimal subtotal,
            BigDecimal discountAmount,
            String discountLabel,
            BigDecimal deliveryFee,
            BigDecimal totalAmount,
            Order.PaymentMethod paymentMethod,
            Order.PaymentStatus paymentStatus,
            String upiUri,
            String upiReference,
            Order.OrderStatus orderStatus,
            String notes,
            LocalDateTime createdAt,
            List<OrderItemDto> items
    ) {}
}
