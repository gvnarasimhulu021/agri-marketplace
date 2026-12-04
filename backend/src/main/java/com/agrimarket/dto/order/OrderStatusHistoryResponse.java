package com.agrimarket.dto.order;

import com.agrimarket.enums.OrderStatus;

import java.time.Instant;

public record OrderStatusHistoryResponse(
        Long id,
        OrderStatus fromStatus,
        OrderStatus toStatus,
        String changedByName,
        String note,
        Instant createdAt
) {
}
