package com.venkataguruswamich.order.dto;

import com.venkataguruswamich.order.model.OrderRecord;
import com.venkataguruswamich.order.model.OrderStatus;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public record OrderResponse(
        Long id,
        Long productId,
        String productSku,
        String customerEmail,
        String shippingAddress,
        Integer quantity,
        BigDecimal totalAmount,
        OrderStatus status,
        List<OrderItemResponse> items,
        Instant createdAt,
        Instant updatedAt
) {
    public static OrderResponse fromEntity(OrderRecord order) {
        List<OrderItemResponse> itemResponses = order.getItems() == null
                ? List.of()
                : order.getItems().stream()
                .map(OrderItemResponse::fromEntity)
                .toList();

        return new OrderResponse(
                order.getId(),
                order.getProductId(),
                order.getProductSku(),
                order.getCustomerEmail(),
                order.getShippingAddress(),
                order.getQuantity(),
                order.getTotalAmount(),
                order.getStatus(),
                itemResponses,
                order.getCreatedAt(),
                order.getUpdatedAt()
        );
    }
}
