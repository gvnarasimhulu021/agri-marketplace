package com.agrimarket.repository;

import com.agrimarket.entity.OrderStatusHistory;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

public interface OrderStatusHistoryRepository extends JpaRepository<OrderStatusHistory, Long> {

    List<OrderStatusHistory> findByOrderIdOrderByCreatedAtAsc(Long orderId);

    @Modifying
    @Query("update OrderStatusHistory h set h.changedBy = null where h.changedBy.id = :userId")
    @Transactional
    void clearChangedBy(@Param("userId") Long userId);
}
