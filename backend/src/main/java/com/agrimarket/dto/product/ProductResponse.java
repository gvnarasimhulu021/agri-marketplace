package com.agrimarket.dto.product;

import com.agrimarket.enums.ProductCategory;
import com.agrimarket.enums.ProductStatus;
import com.agrimarket.enums.ProductUnit;

import java.math.BigDecimal;
import java.time.Instant;

public record ProductResponse(
        Long id,
        Long farmerId,
        String farmerName,
        String farmName,
        String title,
        String description,
        ProductCategory category,
        String categoryLabel,
        BigDecimal pricePerUnit,
        ProductUnit unit,
        int stockQuantity,
        String harvestLocation,
        String imageUrl,
        ProductStatus status,
        Instant createdAt,
        Instant updatedAt
) {
}
