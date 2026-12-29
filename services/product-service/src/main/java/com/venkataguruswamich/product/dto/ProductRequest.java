package com.venkataguruswamich.product.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

public record ProductRequest(
        @NotBlank(message = "SKU is required")
        @Size(max = 64, message = "SKU must be at most 64 characters")
        String sku,

        @NotBlank(message = "Name is required")
        @Size(max = 160, message = "Name must be at most 160 characters")
        String name,

        @Size(max = 500, message = "Description must be at most 500 characters")
        String description,

        @Size(max = 64, message = "Category must be at most 64 characters")
        String category,

        @NotNull(message = "Price is required")
        @DecimalMin(value = "0.01", message = "Price must be greater than zero")
        BigDecimal price,

        @Min(value = 0, message = "Discount percent cannot be negative")
        @Max(value = 100, message = "Discount percent cannot exceed 100")
        Integer discountPercent,

        @Size(max = 500, message = "Image URL must be at most 500 characters")
        String imageUrl,

        @NotNull(message = "Stock quantity is required")
        @Min(value = 0, message = "Stock quantity cannot be negative")
        Integer stockQuantity
) {
    public ProductRequest(String sku, String name, String description, BigDecimal price, Integer stockQuantity) {
        this(sku, name, description, "General", price, 0, null, stockQuantity);
    }

    public String resolvedCategory() {
        return (category == null || category.isBlank()) ? "General" : category.trim();
    }

    public int resolvedDiscountPercent() {
        return discountPercent == null ? 0 : discountPercent;
    }

    public String resolvedImageUrl() {
        return (imageUrl == null || imageUrl.isBlank()) ? null : imageUrl.trim();
    }
}
