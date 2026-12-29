package com.venkataguruswamich.order.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.venkataguruswamich.order.client.ProductClient;
import com.venkataguruswamich.order.dto.OrderItemRequest;
import com.venkataguruswamich.order.dto.OrderRequest;
import com.venkataguruswamich.order.dto.ProductInfo;
import com.venkataguruswamich.order.dto.UpdateOrderStatusRequest;
import com.venkataguruswamich.order.model.OrderStatus;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.util.List;

import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class OrderControllerIT {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockitoBean
    private ProductClient productClient;

    @Test
    void healthAndMultiItemOrderLifecycleWorkEndToEnd() throws Exception {
        mockMvc.perform(get("/actuator/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("UP"));

        when(productClient.reserveProduct(1L, 2))
                .thenReturn(new ProductInfo(1L, "SKU-1001", "Cloud DevOps Handbook", new BigDecimal("39.99"), 0, new BigDecimal("39.99"), 98));
        when(productClient.reserveProduct(2L, 1))
                .thenReturn(new ProductInfo(2L, "SKU-1002", "Mechanical Keyboard", new BigDecimal("100.00"), 10, new BigDecimal("90.00"), 44));

        OrderRequest request = new OrderRequest(
                null,
                "learner@example.com",
                "42 DevOps Street",
                null,
                List.of(new OrderItemRequest(1L, 2), new OrderItemRequest(2L, 1))
        );

        String createdBody = mockMvc.perform(post("/api/v1/orders")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.productSku").value("SKU-1001 +1"))
                .andExpect(jsonPath("$.totalAmount").value(169.98))
                .andExpect(jsonPath("$.status").value("CONFIRMED"))
                .andExpect(jsonPath("$.items.length()").value(2))
                .andReturn()
                .getResponse()
                .getContentAsString();

        Long orderId = objectMapper.readTree(createdBody).get("id").asLong();

        mockMvc.perform(get("/api/v1/orders").param("email", "learner@example.com"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(orderId));

        mockMvc.perform(patch("/api/v1/orders/{id}/status", orderId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new UpdateOrderStatusRequest(OrderStatus.SHIPPED))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("SHIPPED"));

        mockMvc.perform(patch("/api/v1/orders/{id}/status", orderId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new UpdateOrderStatusRequest(OrderStatus.DELIVERED))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("DELIVERED"));
    }

    @Test
    void createOrderValidatesRequestPayload() throws Exception {
        OrderRequest invalid = new OrderRequest(1L, "not-an-email", 0);

        mockMvc.perform(post("/api/v1/orders")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(invalid)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("Validation Failed"));
    }
}
