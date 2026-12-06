package com.maatika.app.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "products")
public class Product {

    public enum Category {
        SWEETS,
        SNACKS,
        GIFT_BOXES
    }

    public enum DeliveryMode {
        LOCAL_FRESH,
        COURIER_READY
    }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 100)
    private String slug;

    @Column(nullable = false, length = 140)
    private String name;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private Category category;

    @Column(name = "festival_tag", nullable = false, length = 100)
    private String festivalTag;

    @Column(nullable = false, length = 400)
    private String description;

    @Column(name = "weight_label", nullable = false, length = 50)
    private String weightLabel;

    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal price;

    @Enumerated(EnumType.STRING)
    @Column(name = "delivery_mode", nullable = false, length = 30)
    private DeliveryMode deliveryMode;

    @Column(name = "prep_time_label", nullable = false, length = 40)
    private String prepTimeLabel;

    @Column(name = "batch_code", nullable = false, length = 40)
    private String batchCode;

    @Column(name = "fssai_badge", nullable = false, length = 60)
    private String fssaiBadge = "FSSAI Certified Kitchen";

    @Lob
    @Column(name = "image_url", nullable = false, columnDefinition = "LONGTEXT")
    private String imageUrl;

    @Column(name = "is_popular", nullable = false)
    private boolean popular = false;

    @Column(name = "is_available", nullable = false)
    private boolean available = true;

    @Column(name = "stock_packs", nullable = false)
    private int stockPacks = 40;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt = LocalDateTime.now();

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt = LocalDateTime.now();

    @PreUpdate
    public void onUpdate() {
        this.updatedAt = LocalDateTime.now();
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getSlug() { return slug; }
    public void setSlug(String slug) { this.slug = slug; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public Category getCategory() { return category; }
    public void setCategory(Category category) { this.category = category; }

    public String getFestivalTag() { return festivalTag; }
    public void setFestivalTag(String festivalTag) { this.festivalTag = festivalTag; }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }

    public String getWeightLabel() { return weightLabel; }
    public void setWeightLabel(String weightLabel) { this.weightLabel = weightLabel; }

    public BigDecimal getPrice() { return price; }
    public void setPrice(BigDecimal price) { this.price = price; }

    public DeliveryMode getDeliveryMode() { return deliveryMode; }
    public void setDeliveryMode(DeliveryMode deliveryMode) { this.deliveryMode = deliveryMode; }

    public String getPrepTimeLabel() { return prepTimeLabel; }
    public void setPrepTimeLabel(String prepTimeLabel) { this.prepTimeLabel = prepTimeLabel; }

    public String getBatchCode() { return batchCode; }
    public void setBatchCode(String batchCode) { this.batchCode = batchCode; }

    public String getFssaiBadge() { return fssaiBadge; }
    public void setFssaiBadge(String fssaiBadge) { this.fssaiBadge = fssaiBadge; }

    public String getImageUrl() { return imageUrl; }
    public void setImageUrl(String imageUrl) { this.imageUrl = imageUrl; }

    public boolean isPopular() { return popular; }
    public void setPopular(boolean popular) { this.popular = popular; }

    public boolean isAvailable() { return available; }
    public void setAvailable(boolean available) { this.available = available; }

    public int getStockPacks() { return stockPacks; }
    public void setStockPacks(int stockPacks) { this.stockPacks = stockPacks; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }

    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }
}
