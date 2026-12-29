package com.venkataguruswamich.order.dto;

import java.math.BigDecimal;
import java.math.RoundingMode;

public record ProductInfo(
        Long id,
        String sku,
        String name,
        BigDecimal price,
        Integer discountPercent,
        BigDecimal effectivePrice,
        Integer stockQuantity
) {
    public ProductInfo(Long id, String sku, String name, BigDecimal price, Integer stockQuantity) {
        this(id, sku, name, price, 0, price, stockQuantity);
    }

    public BigDecimal resolvedUnitPrice() {
        if (effectivePrice != null) {
            return effectivePrice.setScale(2, RoundingMode.HALF_UP);
        }
        int discount = discountPercent == null ? 0 : discountPercent;
        BigDecimal multiplier = BigDecimal.valueOf(100 - discount)
                .divide(BigDecimal.valueOf(100), 4, RoundingMode.HALF_UP);
        return price.multiply(multiplier).setScale(2, RoundingMode.HALF_UP);
    }
}
