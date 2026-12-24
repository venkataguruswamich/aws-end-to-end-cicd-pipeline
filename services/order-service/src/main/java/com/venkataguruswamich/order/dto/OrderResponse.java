package com.venkataguruswamich.order.dto;

import com.venkataguruswamich.order.model.OrderRecord;
import com.venkataguruswamich.order.model.OrderStatus;

import java.math.BigDecimal;
import java.time.Instant;

public record OrderResponse(
        Long id,
        Long productId,
        String productSku,
        String customerEmail,
        Integer quantity,
        BigDecimal totalAmount,
        OrderStatus status,
        Instant createdAt
) {
    public static OrderResponse fromEntity(OrderRecord order) {
        return new OrderResponse(
                order.getId(),
                order.getProductId(),
                order.getProductSku(),
                order.getCustomerEmail(),
                order.getQuantity(),
                order.getTotalAmount(),
                order.getStatus(),
                order.getCreatedAt()
        );
    }
}
