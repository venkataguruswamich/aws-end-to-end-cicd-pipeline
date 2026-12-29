package com.venkataguruswamich.order.service;

import com.venkataguruswamich.order.client.ProductClient;
import com.venkataguruswamich.order.dto.OrderItemRequest;
import com.venkataguruswamich.order.dto.OrderRequest;
import com.venkataguruswamich.order.dto.OrderResponse;
import com.venkataguruswamich.order.dto.ProductInfo;
import com.venkataguruswamich.order.exception.OrderNotFoundException;
import com.venkataguruswamich.order.model.OrderRecord;
import com.venkataguruswamich.order.model.OrderStatus;
import com.venkataguruswamich.order.repository.OrderRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class OrderServiceTest {

    @Mock
    private OrderRepository orderRepository;

    @Mock
    private ProductClient productClient;

    @InjectMocks
    private OrderService orderService;

    @Test
    void createSingleItemOrderCalculatesTotalAndConfirms() {
        ProductInfo reserved = new ProductInfo(1L, "SKU-1001", "Cloud Book", new BigDecimal("40.00"), 97);
        when(productClient.reserveProduct(1L, 3)).thenReturn(reserved);
        when(orderRepository.save(any(OrderRecord.class))).thenAnswer(invocation -> {
            OrderRecord record = invocation.getArgument(0);
            record.setId(10L);
            return record;
        });

        OrderResponse response = orderService.createOrder(new OrderRequest(1L, "buyer@example.com", 3));

        assertThat(response.id()).isEqualTo(10L);
        assertThat(response.productSku()).isEqualTo("SKU-1001");
        assertThat(response.totalAmount()).isEqualByComparingTo("120.00");
        assertThat(response.status()).isEqualTo(OrderStatus.CONFIRMED);
        assertThat(response.items()).hasSize(1);
    }

    @Test
    void createMultiItemOrderAppliesDiscountsAndSumsTotals() {
        ProductInfo p1 = new ProductInfo(1L, "SKU-1001", "Cloud Book", new BigDecimal("50.00"), 10, new BigDecimal("45.00"), 90);
        ProductInfo p2 = new ProductInfo(2L, "SKU-1002", "Keyboard", new BigDecimal("100.00"), 20, null, 20);
        when(productClient.reserveProduct(1L, 2)).thenReturn(p1);
        when(productClient.reserveProduct(2L, 1)).thenReturn(p2);
        when(orderRepository.save(any(OrderRecord.class))).thenAnswer(invocation -> {
            OrderRecord record = invocation.getArgument(0);
            record.setId(11L);
            return record;
        });

        OrderRequest request = new OrderRequest(
                null,
                "shopper@example.com",
                "123 Cloud Way, Bengaluru",
                null,
                List.of(new OrderItemRequest(1L, 2), new OrderItemRequest(2L, 1))
        );

        OrderResponse response = orderService.createOrder(request);

        assertThat(response.id()).isEqualTo(11L);
        assertThat(response.productSku()).isEqualTo("SKU-1001 +1");
        assertThat(response.quantity()).isEqualTo(3);
        assertThat(response.totalAmount()).isEqualByComparingTo("170.00");
        assertThat(response.items()).hasSize(2);
        assertThat(response.shippingAddress()).isEqualTo("123 Cloud Way, Bengaluru");
    }

    @Test
    void listOrdersFiltersByEmail() {
        OrderRecord record = new OrderRecord(1L, "SKU-1001", "guru@example.com", 1, new BigDecimal("39.99"), OrderStatus.CONFIRMED);
        record.setId(1L);
        when(orderRepository.findByCustomerEmailIgnoreCaseOrderByCreatedAtDesc("guru@example.com"))
                .thenReturn(List.of(record));

        List<OrderResponse> results = orderService.listOrders(" guru@example.com ");

        assertThat(results).hasSize(1);
        assertThat(results.getFirst().customerEmail()).isEqualTo("guru@example.com");
    }

    @Test
    void updateOrderStatusFollowsValidWorkflow() {
        OrderRecord record = new OrderRecord(1L, "SKU-1001", "buyer@example.com", 1, new BigDecimal("39.99"), OrderStatus.CONFIRMED);
        record.setId(5L);
        when(orderRepository.findById(5L)).thenReturn(Optional.of(record));
        when(orderRepository.save(any(OrderRecord.class))).thenAnswer(invocation -> invocation.getArgument(0));

        OrderResponse shipped = orderService.updateOrderStatus(5L, OrderStatus.SHIPPED);
        assertThat(shipped.status()).isEqualTo(OrderStatus.SHIPPED);

        OrderResponse delivered = orderService.updateOrderStatus(5L, OrderStatus.DELIVERED);
        assertThat(delivered.status()).isEqualTo(OrderStatus.DELIVERED);

        assertThatThrownBy(() -> orderService.updateOrderStatus(5L, OrderStatus.SHIPPED))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("Invalid order status transition");
    }

    @Test
    void updateOrderStatusRejectsJumpFromConfirmedToDelivered() {
        OrderRecord record = new OrderRecord(1L, "SKU-1001", "buyer@example.com", 1, new BigDecimal("39.99"), OrderStatus.CONFIRMED);
        record.setId(6L);
        when(orderRepository.findById(6L)).thenReturn(Optional.of(record));

        assertThatThrownBy(() -> orderService.updateOrderStatus(6L, OrderStatus.DELIVERED))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("CONFIRMED to DELIVERED");
    }

    @Test
    void getOrderThrowsWhenMissing() {
        when(orderRepository.findById(404L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> orderService.getOrder(404L))
                .isInstanceOf(OrderNotFoundException.class);
    }
}
