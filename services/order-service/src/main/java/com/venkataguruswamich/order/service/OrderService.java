package com.venkataguruswamich.order.service;

import com.venkataguruswamich.order.client.ProductClient;
import com.venkataguruswamich.order.dto.OrderItemRequest;
import com.venkataguruswamich.order.dto.OrderRequest;
import com.venkataguruswamich.order.dto.OrderResponse;
import com.venkataguruswamich.order.dto.ProductInfo;
import com.venkataguruswamich.order.exception.OrderNotFoundException;
import com.venkataguruswamich.order.model.OrderItem;
import com.venkataguruswamich.order.model.OrderRecord;
import com.venkataguruswamich.order.model.OrderStatus;
import com.venkataguruswamich.order.repository.OrderRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.List;

@Service
public class OrderService {

    private final OrderRepository orderRepository;
    private final ProductClient productClient;

    public OrderService(OrderRepository orderRepository, ProductClient productClient) {
        this.orderRepository = orderRepository;
        this.productClient = productClient;
    }

    @Transactional(readOnly = true)
    public List<OrderResponse> listOrders() {
        return listOrders(null);
    }

    @Transactional(readOnly = true)
    public List<OrderResponse> listOrders(String customerEmail) {
        List<OrderRecord> orders = (customerEmail != null && !customerEmail.isBlank())
                ? orderRepository.findByCustomerEmailIgnoreCaseOrderByCreatedAtDesc(customerEmail.trim())
                : orderRepository.findAllByOrderByCreatedAtDesc();

        return orders.stream()
                .map(OrderResponse::fromEntity)
                .toList();
    }

    @Transactional(readOnly = true)
    public OrderResponse getOrder(Long id) {
        OrderRecord order = orderRepository.findById(id)
                .orElseThrow(() -> new OrderNotFoundException(id));
        return OrderResponse.fromEntity(order);
    }

    @Transactional
    public OrderResponse createOrder(OrderRequest request) {
        List<OrderItemRequest> requestedItems = request.resolvedItems();

        List<OrderItem> pendingItems = new ArrayList<>();
        BigDecimal totalAmount = BigDecimal.ZERO;
        int totalQuantity = 0;

        for (OrderItemRequest itemReq : requestedItems) {
            ProductInfo reserved = productClient.reserveProduct(itemReq.productId(), itemReq.quantity());
            BigDecimal unitPrice = reserved.resolvedUnitPrice();
            BigDecimal lineTotal = unitPrice
                    .multiply(BigDecimal.valueOf(itemReq.quantity()))
                    .setScale(2, RoundingMode.HALF_UP);

            totalAmount = totalAmount.add(lineTotal);
            totalQuantity += itemReq.quantity();

            pendingItems.add(new OrderItem(
                    null,
                    reserved.id(),
                    reserved.sku(),
                    reserved.name(),
                    itemReq.quantity(),
                    unitPrice,
                    lineTotal
            ));
        }

        OrderItem first = pendingItems.getFirst();
        String summarySku = pendingItems.size() == 1
                ? first.getProductSku()
                : first.getProductSku() + " +" + (pendingItems.size() - 1);

        OrderRecord order = new OrderRecord(
                first.getProductId(),
                summarySku,
                request.customerEmail().trim(),
                request.shippingAddress(),
                totalQuantity,
                totalAmount.setScale(2, RoundingMode.HALF_UP),
                OrderStatus.CONFIRMED
        );

        for (OrderItem item : pendingItems) {
            order.addItem(item);
        }

        return OrderResponse.fromEntity(orderRepository.save(order));
    }

    @Transactional
    public OrderResponse updateOrderStatus(Long id, OrderStatus newStatus) {
        OrderRecord order = orderRepository.findById(id)
                .orElseThrow(() -> new OrderNotFoundException(id));

        OrderStatus current = order.getStatus();
        if (current == newStatus) {
            return OrderResponse.fromEntity(order);
        }

        if (!isValidTransition(current, newStatus)) {
            throw new IllegalArgumentException(
                    "Invalid order status transition from " + current + " to " + newStatus
            );
        }

        order.setStatus(newStatus);
        return OrderResponse.fromEntity(orderRepository.save(order));
    }

    private boolean isValidTransition(OrderStatus current, OrderStatus next) {
        return switch (current) {
            case CONFIRMED -> next == OrderStatus.SHIPPED || next == OrderStatus.CANCELLED;
            case SHIPPED -> next == OrderStatus.DELIVERED;
            case DELIVERED, CANCELLED -> false;
        };
    }
}
