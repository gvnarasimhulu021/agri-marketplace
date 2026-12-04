package com.agrimarket.repository;

import com.agrimarket.entity.OrderItem;
import org.springframework.data.jpa.repository.JpaRepository;

public interface OrderItemRepository extends JpaRepository<OrderItem, Long> {

    /** Used by product deletion to decide soft vs. hard delete. */
    boolean existsByProductId(Long productId);
}
