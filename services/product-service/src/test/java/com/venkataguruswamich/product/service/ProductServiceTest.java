package com.venkataguruswamich.product.service;

import com.venkataguruswamich.product.dto.ProductRequest;
import com.venkataguruswamich.product.dto.ProductResponse;
import com.venkataguruswamich.product.exception.InsufficientStockException;
import com.venkataguruswamich.product.exception.ProductNotFoundException;
import com.venkataguruswamich.product.model.Product;
import com.venkataguruswamich.product.repository.ProductRepository;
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
class ProductServiceTest {

    @Mock
    private ProductRepository productRepository;

    @InjectMocks
    private ProductService productService;

    @Test
    void createProductSavesAndReturnsResponse() {
        ProductRequest request = new ProductRequest("SKU-2001", "Monitor", "27 inch display", new BigDecimal("249.99"), 10);
        when(productRepository.existsBySku("SKU-2001")).thenReturn(false);
        when(productRepository.save(any(Product.class))).thenAnswer(invocation -> {
            Product saved = invocation.getArgument(0);
            saved.setId(1L);
            return saved;
        });

        ProductResponse response = productService.createProduct(request);

        assertThat(response.id()).isEqualTo(1L);
        assertThat(response.sku()).isEqualTo("SKU-2001");
        assertThat(response.stockQuantity()).isEqualTo(10);
    }

    @Test
    void createProductRejectsDuplicateSku() {
        ProductRequest request = new ProductRequest("SKU-2001", "Monitor", "27 inch display", new BigDecimal("249.99"), 10);
        when(productRepository.existsBySku("SKU-2001")).thenReturn(true);

        assertThatThrownBy(() -> productService.createProduct(request))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("SKU-2001");
    }

    @Test
    void reserveStockDecrementsQuantity() {
        Product product = new Product("SKU-2002", "Mouse", "Wireless mouse", new BigDecimal("29.99"), 8);
        product.setId(2L);
        when(productRepository.findById(2L)).thenReturn(Optional.of(product));
        when(productRepository.save(any(Product.class))).thenAnswer(invocation -> invocation.getArgument(0));

        ProductResponse response = productService.reserveStock(2L, 3);

        assertThat(response.stockQuantity()).isEqualTo(5);
    }

    @Test
    void reserveStockThrowsWhenInsufficient() {
        Product product = new Product("SKU-2002", "Mouse", "Wireless mouse", new BigDecimal("29.99"), 2);
        product.setId(2L);
        when(productRepository.findById(2L)).thenReturn(Optional.of(product));

        assertThatThrownBy(() -> productService.reserveStock(2L, 5))
                .isInstanceOf(InsufficientStockException.class)
                .hasMessageContaining("Insufficient stock");
    }

    @Test
    void getProductThrowsWhenMissing() {
        when(productRepository.findById(99L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> productService.getProduct(99L))
                .isInstanceOf(ProductNotFoundException.class);
    }
}
