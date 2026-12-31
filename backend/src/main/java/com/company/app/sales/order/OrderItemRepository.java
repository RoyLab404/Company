package com.company.app.sales.order;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface OrderItemRepository extends JpaRepository<OrderItem, UUID> {
    List<OrderItem> findByOrderIdIn(List<UUID> orderIds);

    List<OrderItem> findByOrderId(UUID orderId);
}
