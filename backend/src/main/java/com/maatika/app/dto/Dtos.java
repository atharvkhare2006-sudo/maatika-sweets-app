package com.maatika.app.dto;

import com.maatika.app.entity.Offer;
import com.maatika.app.entity.Order;
import com.maatika.app.entity.Product;
import com.maatika.app.entity.User;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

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
            @Size(max = 100) String slug,
            @NotBlank @Size(max = 140) String name,
            @NotNull Product.Category category,
            @NotBlank @Size(max = 100) String festivalTag,
            @NotBlank @Size(max = 400) String description,
            @NotBlank @Size(max = 50) String weightLabel,
            @NotNull @DecimalMin(value = "1.00") BigDecimal price,
            @NotNull Product.DeliveryMode deliveryMode,
            @NotBlank @Size(max = 40) String prepTimeLabel,
            @Size(max = 40) String batchCode,
            @Size(max = 60) String fssaiBadge,
            @NotBlank @Size(max = 800000) String imageUrl,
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
            Order.PaymentStatus paymentStatus,
            @Size(max = 100) String deliveryBoyName,
            @Size(max = 20) String deliveryBoyPhone,
            @Min(0) @Max(180) Integer etaMinutes
    ) {}

    public record FeedbackRequest(
            @Min(1) @Max(5) int rating,
            @NotBlank @Size(max = 400) String comment
    ) {}

    public record CopySuggestRequest(
            @NotBlank String name,
            @NotNull Product.Category category,
            String festivalTag,
            String weightLabel
    ) {}

    public record CopySuggestResponse(String description) {}

    public record InventoryForecastItem(
            Long productId,
            String productName,
            String batchCode,
            int stockPacks,
            int unitsSold,
            int estimatedDaysLeft,
            String alertLevel
    ) {}

    public record CustomerSegmentDto(
            String segmentName,
            String description,
            int customerCount,
            String suggestedPromoCode,
            int suggestedDiscountPercent
    ) {}

    public record SentimentReviewDto(
            String orderNumber,
            String customerName,
            int rating,
            String comment,
            String sentiment
    ) {}

    public record AdminAnalyticsDto(
            BigDecimal totalRevenue,
            int totalOrders,
            int deliveredOrders,
            int outForDeliveryOrders,
            int avgEtaMinutes,
            int onTimeRatePct,
            Map<String, Integer> statusBreakdown,
            List<InventoryForecastItem> inventoryForecasts,
            List<CustomerSegmentDto> customerSegments,
            int positiveReviews,
            int neutralReviews,
            int attentionReviews,
            List<SentimentReviewDto> recentReviews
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
            BigDecimal gstAmount,
            BigDecimal totalAmount,
            Order.PaymentMethod paymentMethod,
            Order.PaymentStatus paymentStatus,
            String upiUri,
            String upiReference,
            Order.OrderStatus orderStatus,
            String deliveryBoyName,
            String deliveryBoyPhone,
            Integer etaMinutes,
            Integer feedbackRating,
            String feedbackComment,
            String notes,
            LocalDateTime createdAt,
            List<OrderItemDto> items
    ) {}
}
