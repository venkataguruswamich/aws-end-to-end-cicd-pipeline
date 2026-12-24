package com.venkataguruswamich.order.service;

import com.venkataguruswamich.order.client.ProductClient;
import com.venkataguruswamich.order.dto.OrderRequest;
import com.venkataguruswamich.order.dto.OrderResponse;
import com.venkataguruswamich.order.dto.ProductInfo;
import com.venkataguruswamich.order.exception.OrderNotFoundException;
import com.venkataguruswamich.order.model.OrderRecord;
import com.venkataguruswamich.order.model.OrderStatus;
import com.venkataguruswamich.order.repository.OrderRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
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
        return orderRepository.findAll()
                .stream()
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
        ProductInfo reserved = productClient.reserveProduct(request.productId(), request.quantity());
        BigDecimal totalAmount = reserved.price().multiply(BigDecimal.valueOf(request.quantity()));

        OrderRecord order = new OrderRecord(
                reserved.id(),
                reserved.sku(),
                request.customerEmail(),
                request.quantity(),
                totalAmount,
                OrderStatus.CONFIRMED
        );

        return OrderResponse.fromEntity(orderRepository.save(order));
    }
}
