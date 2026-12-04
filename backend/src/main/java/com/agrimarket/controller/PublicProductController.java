package com.agrimarket.controller;

import com.agrimarket.dto.common.PageResponse;
import com.agrimarket.dto.product.FacetOption;
import com.agrimarket.dto.product.ProductCardResponse;
import com.agrimarket.dto.product.ProductResponse;
import com.agrimarket.enums.ProductCategory;
import com.agrimarket.exception.NotImplementedException;
import com.agrimarket.service.ProductService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.math.BigDecimal;
import java.util.List;

@RestController
@RequestMapping("/api/products")
@Tag(name = "Public catalog")
@Validated
public class PublicProductController {

    private final ProductService productService;

    public PublicProductController(ProductService productService) {
        this.productService = productService;
    }

    @Operation(summary = "Search active products from active farmers")
    @GetMapping
    public PageResponse<ProductCardResponse> search(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) ProductCategory category,
            @RequestParam(required = false) String location,
            @RequestParam(required = false) BigDecimal minPrice,
            @RequestParam(required = false) BigDecimal maxPrice,
            @RequestParam(required = false) Long farmerId,
            @RequestParam(defaultValue = "newest") String sort,
            @RequestParam(defaultValue = "0") @Min(0) int page,
            @RequestParam(defaultValue = "12") @Min(1) @Max(60) int size) {
        return productService.publicSearch(q, category, location, minPrice, maxPrice, farmerId, sort, page, size);
    }

    @Operation(summary = "Product detail")
    @GetMapping("/{id}")
    public ProductResponse get(@PathVariable Long id) {
        return productService.publicGet(id);
    }

    @Operation(summary = "Category facets with product counts")
    @GetMapping("/categories")
    public List<FacetOption> categories() {
        return productService.categoryFacets();
    }

    @Operation(summary = "Harvest-location facets with product counts")
    @GetMapping("/locations")
    public List<FacetOption> locations() {
        return productService.locationFacets();
    }

    @Operation(summary = "Reserved for v1 - reviews are not implemented")
    @GetMapping("/{id}/reviews")
    public Object reviews(@PathVariable Long id) {
        throw new NotImplementedException("Product reviews are not available in v1.");
    }
}
