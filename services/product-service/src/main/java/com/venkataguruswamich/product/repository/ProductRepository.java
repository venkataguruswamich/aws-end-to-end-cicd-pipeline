package com.venkataguruswamich.product.repository;

import com.venkataguruswamich.product.model.Product;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

public interface ProductRepository extends JpaRepository<Product, Long> {

    Optional<Product> findBySku(String sku);

    boolean existsBySku(String sku);

    List<Product> findByCategoryIgnoreCase(String category);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("UPDATE Product p SET p.stockQuantity = p.stockQuantity - :quantity, p.updatedAt = :now "
            + "WHERE p.id = :id AND p.stockQuantity >= :quantity")
    int decrementStockIfAvailable(
            @Param("id") Long id,
            @Param("quantity") int quantity,
            @Param("now") Instant now
    );
}
