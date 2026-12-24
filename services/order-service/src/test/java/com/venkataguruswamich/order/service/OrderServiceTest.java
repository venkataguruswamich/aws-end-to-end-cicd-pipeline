package com.venkataguruswamich.order.service;

import com.venkataguruswamich.order.client.ProductClient;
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
    void createOrderCalculatesTotalAndConfirms() {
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
    }

    @Test
    void getOrderThrowsWhenMissing() {
        when(orderRepository.findById(404L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> orderService.getOrder(404L))
                .isInstanceOf(OrderNotFoundException.class);
    }
}
