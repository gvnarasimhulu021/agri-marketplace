package com.agrimarket.dto.order;

import com.agrimarket.enums.OrderStatus;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record OrderStatusUpdateRequest(

        @NotNull(message = "status is required")
        OrderStatus status,

        @Size(max = 300, message = "note must be at most 300 characters")
        String note
) {
}
