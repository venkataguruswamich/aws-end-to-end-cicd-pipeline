package com.venkataguruswamich.order.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.util.List;

public record OrderRequest(
        Long productId,

        @NotBlank(message = "Customer email is required")
        @Email(message = "Customer email must be valid")
        String customerEmail,

        @Size(max = 255, message = "Shipping address must be at most 255 characters")
        String shippingAddress,

        @Min(value = 1, message = "Quantity must be at least 1")
        Integer quantity,

        @Valid
        List<OrderItemRequest> items
) {
    public OrderRequest(Long productId, String customerEmail, Integer quantity) {
        this(productId, customerEmail, null, quantity, null);
    }

    public List<OrderItemRequest> resolvedItems() {
        if (items != null && !items.isEmpty()) {
            return items;
        }
        if (productId == null) {
            throw new IllegalArgumentException("Either items or productId must be provided");
        }
        if (quantity == null || quantity < 1) {
            throw new IllegalArgumentException("Quantity must be at least 1");
        }
        return List.of(new OrderItemRequest(productId, quantity));
    }
}
