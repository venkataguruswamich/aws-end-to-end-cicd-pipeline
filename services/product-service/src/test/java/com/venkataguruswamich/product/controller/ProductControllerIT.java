package com.venkataguruswamich.product.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.venkataguruswamich.product.dto.ProductRequest;
import com.venkataguruswamich.product.dto.ReserveStockRequest;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class ProductControllerIT {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void healthAndSeededProductsWork() throws Exception {
        mockMvc.perform(get("/actuator/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("UP"));

        mockMvc.perform(get("/api/v1/products"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].sku").exists())
                .andExpect(jsonPath("$[0].category").exists())
                .andExpect(jsonPath("$[0].effectivePrice").exists());

        mockMvc.perform(get("/api/v1/products").param("category", "Electronics"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].category").value("Electronics"));
    }

    @Test
    void createUpdateReserveAndDeleteProductEndToEnd() throws Exception {
        ProductRequest createReq = new ProductRequest(
                "SKU-IT-01", "Headset", "Noise cancelling", "Electronics",
                new BigDecimal("100.00"), 10, null, 12
        );

        String responseBody = mockMvc.perform(post("/api/v1/products")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(createReq)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.sku").value("SKU-IT-01"))
                .andExpect(jsonPath("$.effectivePrice").value(90.00))
                .andReturn()
                .getResponse()
                .getContentAsString();

        Long id = objectMapper.readTree(responseBody).get("id").asLong();

        ProductRequest updateReq = new ProductRequest(
                "SKU-IT-01", "Headset Pro", "Upgraded studio headset", "Electronics",
                new BigDecimal("120.00"), 25, null, 15
        );

        mockMvc.perform(put("/api/v1/products/{id}", id)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(updateReq)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Headset Pro"))
                .andExpect(jsonPath("$.effectivePrice").value(90.00))
                .andExpect(jsonPath("$.stockQuantity").value(15));

        mockMvc.perform(post("/api/v1/products/{id}/reserve", id)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new ReserveStockRequest(4))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.stockQuantity").value(11));

        mockMvc.perform(post("/api/v1/products/{id}/reserve", id)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new ReserveStockRequest(50))))
                .andExpect(status().isConflict());

        mockMvc.perform(delete("/api/v1/products/{id}", id))
                .andExpect(status().isNoContent());
    }
}
