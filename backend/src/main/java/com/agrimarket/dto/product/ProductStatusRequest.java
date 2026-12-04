package com.agrimarket.dto.product;

import com.agrimarket.enums.ProductStatus;
import jakarta.validation.constraints.NotNull;

/**
 * Admin moderation payload. Only ACTIVE and BLOCKED are valid; stock-driven
 * OUT_OF_STOCK is set by the system.
 */
public record ProductStatusRequest(

        @NotNull(message = "status is required")
        ProductStatus status
) {
}
