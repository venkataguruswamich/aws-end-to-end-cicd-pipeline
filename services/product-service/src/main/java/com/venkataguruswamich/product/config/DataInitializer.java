package com.venkataguruswamich.product.config;

import com.venkataguruswamich.product.model.Product;
import com.venkataguruswamich.product.repository.ProductRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.math.BigDecimal;
import java.util.List;

@Configuration
public class DataInitializer {

    @Bean
    CommandLineRunner seedProducts(ProductRepository productRepository) {
        return args -> {
            if (productRepository.count() == 0) {
                productRepository.saveAll(List.of(
                        new Product(
                                "SKU-1001",
                                "Cloud DevOps Handbook",
                                "Practical guide to CI/CD pipelines, Terraform, containers, and Kubernetes operations.",
                                "Books",
                                new BigDecimal("39.99"),
                                15,
                                null,
                                100
                        ),
                        new Product(
                                "SKU-1002",
                                "Mechanical Keyboard",
                                "Tactile hot-swappable compact wireless keyboard engineered for deep focus.",
                                "Electronics",
                                new BigDecimal("89.50"),
                                10,
                                null,
                                45
                        ),
                        new Product(
                                "SKU-1003",
                                "USB-C Docking Station",
                                "Dual 4K multi-monitor docking hub with Gigabit Ethernet and 100W PD pass-through.",
                                "Electronics",
                                new BigDecimal("129.00"),
                                0,
                                null,
                                30
                        ),
                        new Product(
                                "SKU-1004",
                                "Minimalist Desk Mat",
                                "Water-resistant vegan leather extended desk pad with stitched low-friction edges.",
                                "Workspace",
                                new BigDecimal("34.00"),
                                0,
                                null,
                                60
                        ),
                        new Product(
                                "SKU-1005",
                                "Insulated Studio Mug",
                                "Double-wall stainless steel 12oz thermal mug that keeps coffee warm for hours.",
                                "Lifestyle",
                                new BigDecimal("24.99"),
                                20,
                                null,
                                22
                        ),
                        new Product(
                                "SKU-1006",
                                "Heavyweight Cotton Hoodie",
                                "Brushed organic fleece hoodie in slate charcoal with relaxed modern tailoring.",
                                "Apparel",
                                new BigDecimal("68.00"),
                                0,
                                null,
                                12
                        )
                ));
            }
        };
    }
}
