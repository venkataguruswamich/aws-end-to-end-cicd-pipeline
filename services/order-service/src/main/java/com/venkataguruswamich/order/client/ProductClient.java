package com.venkataguruswamich.order.client;

import com.venkataguruswamich.order.dto.ProductInfo;
import com.venkataguruswamich.order.exception.ProductServiceException;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

import java.util.Map;

@Component
public class ProductClient {

    private final RestClient productRestClient;

    public ProductClient(RestClient productRestClient) {
        this.productRestClient = productRestClient;
    }

    public ProductInfo reserveProduct(Long productId, int quantity) {
        try {
            ProductInfo response = productRestClient.post()
                    .uri("/api/v1/products/{id}/reserve", productId)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(Map.of("quantity", quantity))
                    .retrieve()
                    .body(ProductInfo.class);
            if (response == null) {
                throw new ProductServiceException("Empty response received from product-service for product " + productId);
            }
            return response;
        } catch (RestClientException ex) {
            throw new ProductServiceException("Failed to reserve stock in product-service for product " + productId, ex);
        }
    }
}
