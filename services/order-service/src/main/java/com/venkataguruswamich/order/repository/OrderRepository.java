package com.venkataguruswamich.order.repository;

import com.venkataguruswamich.order.model.OrderRecord;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface OrderRepository extends JpaRepository<OrderRecord, Long> {

    List<OrderRecord> findByCustomerEmailIgnoreCaseOrderByCreatedAtDesc(String customerEmail);

    List<OrderRecord> findAllByOrderByCreatedAtDesc();
}
