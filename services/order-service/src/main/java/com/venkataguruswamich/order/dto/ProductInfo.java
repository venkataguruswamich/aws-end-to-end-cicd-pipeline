package com.venkataguruswamich.order.dto;

import java.math.BigDecimal;

public record ProductInfo(
        Long id,
        String sku,
        String name,
        BigDecimal price,
        Integer stockQuantity
) {
}
