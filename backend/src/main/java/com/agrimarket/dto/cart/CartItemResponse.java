package com.agrimarket.dto.cart;

import com.agrimarket.enums.ProductStatus;
import com.agrimarket.enums.ProductUnit;

import java.math.BigDecimal;

public record CartItemResponse(
        Long id,
        Long productId,
        String title,
        String imageUrl,
        BigDecimal pricePerUnit,
        ProductUnit unit,
        int quantity,
        BigDecimal lineTotal,
        int availableStock,
        ProductStatus productStatus,
        Long farmerId,
        String farmerName
) {
}
