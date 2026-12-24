package com.venkataguruswamich.order.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.venkataguruswamich.order.client.ProductClient;
import com.venkataguruswamich.order.dto.OrderRequest;
import com.venkataguruswamich.order.dto.ProductInfo;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;

import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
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
    void healthAndOrderCreationWorkEndToEnd() throws Exception {
        mockMvc.perform(get("/actuator/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("UP"));

        when(productClient.reserveProduct(1L, 2))
                .thenReturn(new ProductInfo(1L, "SKU-1001", "Cloud DevOps Handbook", new BigDecimal("39.99"), 98));

        OrderRequest request = new OrderRequest(1L, "learner@example.com", 2);

        mockMvc.perform(post("/api/v1/orders")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.productSku").value("SKU-1001"))
                .andExpect(jsonPath("$.totalAmount").value(79.98))
                .andExpect(jsonPath("$.status").value("CONFIRMED"));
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
