package com.venkataguruswamich.order.repository;

import com.venkataguruswamich.order.model.OrderRecord;
import org.springframework.data.jpa.repository.JpaRepository;

public interface OrderRepository extends JpaRepository<OrderRecord, Long> {
}
