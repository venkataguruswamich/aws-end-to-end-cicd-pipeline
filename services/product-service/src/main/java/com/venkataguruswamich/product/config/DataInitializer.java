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
                        new Product("SKU-1001", "Cloud DevOps Handbook", "Practical guide to CI/CD, Terraform, and Kubernetes", new BigDecimal("39.99"), 100),
                        new Product("SKU-1002", "Mechanical Keyboard", "Tactile compact keyboard for engineers", new BigDecimal("89.50"), 45),
                        new Product("SKU-1003", "USB-C Docking Station", "Multi-monitor docking hub with Ethernet", new BigDecimal("129.00"), 30)
                ));
            }
        };
    }
}
