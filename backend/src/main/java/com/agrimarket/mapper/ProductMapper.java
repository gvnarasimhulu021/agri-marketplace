package com.agrimarket.mapper;

import com.agrimarket.dto.product.ProductCardResponse;
import com.agrimarket.dto.product.ProductResponse;
import com.agrimarket.entity.Product;
import com.agrimarket.entity.User;

public final class ProductMapper {

    private ProductMapper() {
    }

    public static ProductResponse toResponse(Product product) {
        User farmer = product.getFarmer();
        return new ProductResponse(
                product.getId(),
                farmer.getId(),
                farmer.getName(),
                farmer.getFarmName(),
                product.getTitle(),
                product.getDescription(),
                product.getCategory(),
                product.getCategory().getLabel(),
                product.getPricePerUnit(),
                product.getUnit(),
                product.getStockQuantity(),
                product.getHarvestLocation(),
                product.getImageUrl(),
                product.getStatus(),
                product.getCreatedAt(),
                product.getUpdatedAt());
    }

    public static ProductCardResponse toCard(Product product) {
        User farmer = product.getFarmer();
        return new ProductCardResponse(
                product.getId(),
                farmer.getId(),
                farmer.getName(),
                farmer.getFarmName(),
                product.getTitle(),
                product.getCategory(),
                product.getCategory().getLabel(),
                product.getPricePerUnit(),
                product.getUnit(),
                product.getStockQuantity(),
                product.getHarvestLocation(),
                product.getImageUrl(),
                product.getStatus(),
                product.getCreatedAt());
    }
}
