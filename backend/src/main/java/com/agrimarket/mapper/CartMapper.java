package com.agrimarket.mapper;

import com.agrimarket.dto.cart.CartItemResponse;
import com.agrimarket.dto.cart.CartResponse;
import com.agrimarket.entity.CartItem;
import com.agrimarket.entity.Product;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;

public final class CartMapper {

    private CartMapper() {
    }

    public static CartItemResponse toItem(CartItem item) {
        Product product = item.getProduct();
        return new CartItemResponse(
                item.getId(),
                product.getId(),
                product.getTitle(),
                product.getImageUrl(),
                product.getPricePerUnit(),
                product.getUnit(),
                item.getQuantity(),
                lineTotal(product, item.getQuantity()),
                product.getStockQuantity(),
                product.getStatus(),
                product.getFarmer().getId(),
                product.getFarmer().getName());
    }

    public static CartResponse toResponse(List<CartItem> items) {
        List<CartItemResponse> rows = items.stream().map(CartMapper::toItem).toList();
        int itemCount = items.stream().mapToInt(CartItem::getQuantity).sum();
        BigDecimal subtotal = rows.stream()
                .map(CartItemResponse::lineTotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add)
                .setScale(2, RoundingMode.HALF_UP);
        return new CartResponse(rows, rows.size(), itemCount, subtotal);
    }

    public static BigDecimal lineTotal(Product product, int quantity) {
        return product.getPricePerUnit()
                .multiply(BigDecimal.valueOf(quantity))
                .setScale(2, RoundingMode.HALF_UP);
    }
}
