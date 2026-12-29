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
import java.time.Instant;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ProductServiceTest {

    @Mock
    private ProductRepository productRepository;

    @InjectMocks
    private ProductService productService;

    @Test
    void createProductSavesAndComputesEffectivePrice() {
        ProductRequest request = new ProductRequest(
                "SKU-2001", "Monitor", "27 inch display", "Electronics",
                new BigDecimal("200.00"), 15, "https://example.com/monitor.png", 10
        );
        when(productRepository.existsBySku("SKU-2001")).thenReturn(false);
        when(productRepository.save(any(Product.class))).thenAnswer(invocation -> {
            Product saved = invocation.getArgument(0);
            saved.setId(1L);
            return saved;
        });

        ProductResponse response = productService.createProduct(request);

        assertThat(response.id()).isEqualTo(1L);
        assertThat(response.sku()).isEqualTo("SKU-2001");
        assertThat(response.category()).isEqualTo("Electronics");
        assertThat(response.discountPercent()).isEqualTo(15);
        assertThat(response.effectivePrice()).isEqualByComparingTo("170.00");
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
    void updateProductUpdatesFieldsAndReturnsUpdatedResponse() {
        Product existing = new Product("SKU-2001", "Monitor", "Old desc", "Electronics", new BigDecimal("200.00"), 0, null, 5);
        existing.setId(1L);
        ProductRequest request = new ProductRequest(
                "SKU-2001", "Monitor Pro", "Updated desc", "Workspace",
                new BigDecimal("250.00"), 10, null, 20
        );
        when(productRepository.findById(1L)).thenReturn(Optional.of(existing));
        when(productRepository.save(any(Product.class))).thenAnswer(invocation -> invocation.getArgument(0));

        ProductResponse updated = productService.updateProduct(1L, request);

        assertThat(updated.name()).isEqualTo("Monitor Pro");
        assertThat(updated.category()).isEqualTo("Workspace");
        assertThat(updated.discountPercent()).isEqualTo(10);
        assertThat(updated.effectivePrice()).isEqualByComparingTo("225.00");
        assertThat(updated.stockQuantity()).isEqualTo(20);
    }

    @Test
    void updateProductRejectsDuplicateSkuOnRename() {
        Product existing = new Product("SKU-2001", "Monitor", "Desc", new BigDecimal("200.00"), 5);
        existing.setId(1L);
        ProductRequest request = new ProductRequest("SKU-OTHER", "Monitor", "Desc", new BigDecimal("200.00"), 5);
        when(productRepository.findById(1L)).thenReturn(Optional.of(existing));
        when(productRepository.existsBySku("SKU-OTHER")).thenReturn(true);

        assertThatThrownBy(() -> productService.updateProduct(1L, request))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("SKU-OTHER");
    }

    @Test
    void listProductsFiltersByCategoryAndQuery() {
        Product p1 = new Product("SKU-1", "Keyboard", "Mechanical switch", "Electronics", new BigDecimal("90.00"), 0, null, 10);
        Product p2 = new Product("SKU-2", "Mouse", "Wireless optical", "Electronics", new BigDecimal("40.00"), 0, null, 15);
        when(productRepository.findByCategoryIgnoreCase("Electronics")).thenReturn(List.of(p1, p2));

        List<ProductResponse> filtered = productService.listProducts("Electronics", "keyboard");

        assertThat(filtered).hasSize(1);
        assertThat(filtered.getFirst().sku()).isEqualTo("SKU-1");
    }

    @Test
    void reserveStockUsesAtomicDecrementAndReturnsUpdatedProduct() {
        Product updated = new Product("SKU-2002", "Mouse", "Wireless mouse", new BigDecimal("29.99"), 5);
        updated.setId(2L);
        when(productRepository.decrementStockIfAvailable(eq(2L), eq(3), any(Instant.class))).thenReturn(1);
        when(productRepository.findById(2L)).thenReturn(Optional.of(updated));

        ProductResponse response = productService.reserveStock(2L, 3);

        assertThat(response.stockQuantity()).isEqualTo(5);
        verify(productRepository).decrementStockIfAvailable(eq(2L), eq(3), any(Instant.class));
    }

    @Test
    void reserveStockThrowsWhenInsufficient() {
        Product product = new Product("SKU-2002", "Mouse", "Wireless mouse", new BigDecimal("29.99"), 2);
        product.setId(2L);
        when(productRepository.decrementStockIfAvailable(eq(2L), eq(5), any(Instant.class))).thenReturn(0);
        when(productRepository.findById(2L)).thenReturn(Optional.of(product));

        assertThatThrownBy(() -> productService.reserveStock(2L, 5))
                .isInstanceOf(InsufficientStockException.class)
                .hasMessageContaining("Insufficient stock");
    }

    @Test
    void reserveStockThrowsNotFoundWhenProductMissing() {
        when(productRepository.decrementStockIfAvailable(eq(99L), eq(1), any(Instant.class))).thenReturn(0);
        when(productRepository.findById(99L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> productService.reserveStock(99L, 1))
                .isInstanceOf(ProductNotFoundException.class);
    }

    @Test
    void reserveStockRejectsNonPositiveQuantity() {
        assertThatThrownBy(() -> productService.reserveStock(1L, 0))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("positive");
    }

    @Test
    void getProductThrowsWhenMissing() {
        when(productRepository.findById(99L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> productService.getProduct(99L))
                .isInstanceOf(ProductNotFoundException.class);
    }

    @Test
    void deleteProductDeletesWhenExistsAndThrowsWhenMissing() {
        when(productRepository.existsById(10L)).thenReturn(true);
        productService.deleteProduct(10L);
        verify(productRepository).deleteById(10L);

        when(productRepository.existsById(99L)).thenReturn(false);
        assertThatThrownBy(() -> productService.deleteProduct(99L))
                .isInstanceOf(ProductNotFoundException.class);
    }
}
