package com.venkataguruswamich.product.dto;

import com.venkataguruswamich.product.model.Product;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;

public record ProductResponse(
        Long id,
        String sku,
        String name,
        String description,
        String category,
        BigDecimal price,
        Integer discountPercent,
        BigDecimal effectivePrice,
        String imageUrl,
        Integer stockQuantity,
        Instant createdAt,
        Instant updatedAt
) {
    public static ProductResponse fromEntity(Product product) {
        int discount = product.getDiscountPercent() == null ? 0 : product.getDiscountPercent();
        BigDecimal multiplier = BigDecimal.valueOf(100 - discount)
                .divide(BigDecimal.valueOf(100), 4, RoundingMode.HALF_UP);
        BigDecimal effectivePrice = product.getPrice()
                .multiply(multiplier)
                .setScale(2, RoundingMode.HALF_UP);

        return new ProductResponse(
                product.getId(),
                product.getSku(),
                product.getName(),
                product.getDescription(),
                product.getCategory(),
                product.getPrice(),
                discount,
                effectivePrice,
                product.getImageUrl(),
                product.getStockQuantity(),
                product.getCreatedAt(),
                product.getUpdatedAt()
        );
    }
}
