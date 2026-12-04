package com.agrimarket.dto.order;

import jakarta.validation.constraints.Size;

public record CancelOrderRequest(

        @Size(max = 300, message = "reason must be at most 300 characters")
        String reason
) {
}
