package com.agrimarket.dto.product;

import com.agrimarket.enums.ProductCategory;
import com.agrimarket.enums.ProductUnit;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

public record ProductRequest(

        @NotBlank(message = "title is required")
        @Size(min = 3, max = 140, message = "title must be between 3 and 140 characters")
        String title,

        @Size(max = 2000, message = "description must be at most 2000 characters")
        String description,

        @NotNull(message = "category is required")
        ProductCategory category,

        @NotNull(message = "pricePerUnit is required")
        @DecimalMin(value = "0.01", message = "pricePerUnit must be greater than 0")
        @DecimalMax(value = "1000000.00", message = "pricePerUnit cannot exceed 1000000")
        @Digits(integer = 8, fraction = 2, message = "pricePerUnit must have at most 2 decimals")
        BigDecimal pricePerUnit,

        @NotNull(message = "unit is required")
        ProductUnit unit,

        @NotNull(message = "stockQuantity is required")
        @Min(value = 0, message = "stockQuantity cannot be negative")
        @Max(value = 100000, message = "stockQuantity cannot exceed 100000")
        Integer stockQuantity,

        @NotBlank(message = "harvestLocation is required")
        @Size(max = 120, message = "harvestLocation must be at most 120 characters")
        String harvestLocation,

        @Size(max = 500, message = "imageUrl must be at most 500 characters")
        @Pattern(regexp = "^(https?://.+|/uploads/[A-Za-z0-9._-]+)$",
                message = "imageUrl must start with http://, https:// or /uploads/")
        String imageUrl
) {
}
