package com.agrimarket.dto.product;

import com.agrimarket.enums.ProductCategory;
import com.agrimarket.enums.ProductStatus;
import com.agrimarket.enums.ProductUnit;

import java.math.BigDecimal;
import java.time.Instant;

/**
 * Public catalog card. Deliberately lighter than {@link ProductResponse}: the
 * grid only needs the fields below.
 */
public record ProductCardResponse(
        Long id,
        Long farmerId,
        String farmerName,
        String farmName,
        String title,
        ProductCategory category,
        String categoryLabel,
        BigDecimal pricePerUnit,
        ProductUnit unit,
        int stockQuantity,
        String harvestLocation,
        String imageUrl,
        ProductStatus status,
        Instant createdAt
) {
}
