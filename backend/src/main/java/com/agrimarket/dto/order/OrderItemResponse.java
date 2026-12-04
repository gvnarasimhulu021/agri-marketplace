package com.agrimarket.dto.order;

import com.agrimarket.enums.ProductUnit;

import java.math.BigDecimal;

public record OrderItemResponse(
        Long id,
        Long productId,
        String productTitle,
        BigDecimal unitPrice,
        ProductUnit unit,
        int quantity,
        BigDecimal lineTotal
) {
}
