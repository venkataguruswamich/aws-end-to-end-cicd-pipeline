package com.venkataguruswamich.product.service;

import com.venkataguruswamich.product.dto.ProductRequest;
import com.venkataguruswamich.product.dto.ProductResponse;
import com.venkataguruswamich.product.exception.InsufficientStockException;
import com.venkataguruswamich.product.exception.ProductNotFoundException;
import com.venkataguruswamich.product.model.Product;
import com.venkataguruswamich.product.repository.ProductRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.Locale;

@Service
public class ProductService {

    private final ProductRepository productRepository;

    public ProductService(ProductRepository productRepository) {
        this.productRepository = productRepository;
    }

    @Transactional(readOnly = true)
    public List<ProductResponse> listProducts() {
        return listProducts(null, null);
    }

    @Transactional(readOnly = true)
    public List<ProductResponse> listProducts(String category, String query) {
        List<Product> products = (category != null && !category.isBlank() && !"all".equalsIgnoreCase(category.trim()))
                ? productRepository.findByCategoryIgnoreCase(category.trim())
                : productRepository.findAll();

        String normalizedQuery = (query == null) ? "" : query.trim().toLowerCase(Locale.ROOT);
        return products.stream()
                .filter(product -> normalizedQuery.isEmpty() || matchesQuery(product, normalizedQuery))
                .map(ProductResponse::fromEntity)
                .toList();
    }

    @Transactional(readOnly = true)
    public ProductResponse getProduct(Long id) {
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ProductNotFoundException(id));
        return ProductResponse.fromEntity(product);
    }

    @Transactional
    public ProductResponse createProduct(ProductRequest request) {
        if (productRepository.existsBySku(request.sku())) {
            throw new IllegalArgumentException("Product with SKU already exists: " + request.sku());
        }
        Product product = new Product(
                request.sku().trim(),
                request.name().trim(),
                request.description(),
                request.resolvedCategory(),
                request.price(),
                request.resolvedDiscountPercent(),
                request.resolvedImageUrl(),
                request.stockQuantity()
        );
        return ProductResponse.fromEntity(productRepository.save(product));
    }

    @Transactional
    public ProductResponse updateProduct(Long id, ProductRequest request) {
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ProductNotFoundException(id));

        String newSku = request.sku().trim();
        if (!product.getSku().equals(newSku) && productRepository.existsBySku(newSku)) {
            throw new IllegalArgumentException("Product with SKU already exists: " + newSku);
        }

        product.setSku(newSku);
        product.setName(request.name().trim());
        product.setDescription(request.description());
        product.setCategory(request.resolvedCategory());
        product.setPrice(request.price());
        product.setDiscountPercent(request.resolvedDiscountPercent());
        product.setImageUrl(request.resolvedImageUrl());
        product.setStockQuantity(request.stockQuantity());

        return ProductResponse.fromEntity(productRepository.save(product));
    }

    @Transactional
    public ProductResponse reserveStock(Long id, int quantity) {
        if (quantity <= 0) {
            throw new IllegalArgumentException("Quantity must be positive");
        }
        int updated = productRepository.decrementStockIfAvailable(id, quantity, Instant.now());
        if (updated == 0) {
            Product existing = productRepository.findById(id)
                    .orElseThrow(() -> new ProductNotFoundException(id));
            throw new InsufficientStockException(
                    "Insufficient stock for product " + id + ": requested " + quantity + ", available " + existing.getStockQuantity()
            );
        }
        Product updatedProduct = productRepository.findById(id)
                .orElseThrow(() -> new ProductNotFoundException(id));
        return ProductResponse.fromEntity(updatedProduct);
    }

    @Transactional
    public void deleteProduct(Long id) {
        if (!productRepository.existsById(id)) {
            throw new ProductNotFoundException(id);
        }
        productRepository.deleteById(id);
    }

    private boolean matchesQuery(Product product, String query) {
        return containsIgnoreCase(product.getName(), query)
                || containsIgnoreCase(product.getSku(), query)
                || containsIgnoreCase(product.getDescription(), query)
                || containsIgnoreCase(product.getCategory(), query);
    }

    private boolean containsIgnoreCase(String value, String query) {
        return value != null && value.toLowerCase(Locale.ROOT).contains(query);
    }
}
