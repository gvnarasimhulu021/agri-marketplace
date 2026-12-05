package com.agrimarket.dto.admin;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record SettleOrderRequest(
        @NotBlank(message = "payoutReference is required")
        @Size(max = 100, message = "payoutReference must be at most 100 characters")
        String payoutReference
) {
}
