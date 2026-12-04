package com.agrimarket.dto.product;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

public record StockUpdateRequest(

        @NotNull(message = "stockQuantity is required")
        @Min(value = 0, message = "stockQuantity cannot be negative")
        @Max(value = 100000, message = "stockQuantity cannot exceed 100000")
        Integer stockQuantity
) {
}
