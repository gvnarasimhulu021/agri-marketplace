package com.agrimarket.controller;

import com.agrimarket.dto.common.PageResponse;
import com.agrimarket.dto.product.ProductImageResponse;
import com.agrimarket.dto.product.ProductRequest;
import com.agrimarket.dto.product.ProductResponse;
import com.agrimarket.dto.product.StockUpdateRequest;
import com.agrimarket.enums.ProductCategory;
import com.agrimarket.enums.ProductStatus;
import com.agrimarket.security.SecurityUtils;
import com.agrimarket.service.FileStorageService;
import com.agrimarket.service.ProductService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.net.URI;

@RestController
@RequestMapping("/api/farmer/products")
@Tag(name = "Farmer products")
@Validated
public class FarmerProductController {

    private final ProductService productService;
    private final FileStorageService fileStorageService;

    public FarmerProductController(ProductService productService,
                                   FileStorageService fileStorageService) {
        this.productService = productService;
        this.fileStorageService = fileStorageService;
    }

    @Operation(summary = "List the authenticated farmer's products")
    @GetMapping
    public PageResponse<ProductResponse> list(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) ProductCategory category,
            @RequestParam(required = false) ProductStatus status,
            @RequestParam(defaultValue = "0") @Min(0) int page,
            @RequestParam(defaultValue = "12") @Min(1) @Max(60) int size) {
        return productService.farmerProducts(SecurityUtils.currentUserId(), q, category, status, page, size);
    }

    @Operation(summary = "Create a product")
    @PostMapping
    public ResponseEntity<ProductResponse> create(@Valid @RequestBody ProductRequest request) {
        ProductResponse created = productService.create(SecurityUtils.currentUserId(), request);
        return ResponseEntity.created(URI.create("/api/farmer/products/" + created.id())).body(created);
    }

    @Operation(summary = "Get one of the farmer's own products")
    @GetMapping("/{id}")
    public ProductResponse get(@PathVariable Long id) {
        return productService.farmerGet(SecurityUtils.currentUserId(), id);
    }

    @Operation(summary = "Update a product")
    @PutMapping("/{id}")
    public ProductResponse update(@PathVariable Long id, @Valid @RequestBody ProductRequest request) {
        return productService.update(SecurityUtils.currentUserId(), id, request);
    }

    @Operation(summary = "Update stock only")
    @PatchMapping("/{id}/stock")
    public ProductResponse updateStock(@PathVariable Long id, @Valid @RequestBody StockUpdateRequest request) {
        return productService.updateStock(SecurityUtils.currentUserId(), id, request.stockQuantity());
    }

    @Operation(summary = "Delete a product (hard unless referenced by an order)")
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        productService.delete(SecurityUtils.currentUserId(), id);
        return ResponseEntity.status(HttpStatus.NO_CONTENT).build();
    }

    @Operation(summary = "Upload a product image")
    @PostMapping(value = "/{id}/image", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ProductImageResponse uploadImage(@PathVariable Long id,
                                            @RequestParam("file") MultipartFile file) {
        // Ownership is enforced before touching the filesystem.
        productService.farmerGet(SecurityUtils.currentUserId(), id);
        return new ProductImageResponse(fileStorageService.storeProductImage(file));
    }
}
