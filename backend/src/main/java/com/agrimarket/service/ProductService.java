package com.agrimarket.service;

import com.agrimarket.dto.common.PageResponse;
import com.agrimarket.dto.product.FacetOption;
import com.agrimarket.dto.product.ProductCardResponse;
import com.agrimarket.dto.product.ProductRequest;
import com.agrimarket.dto.product.ProductResponse;
import com.agrimarket.entity.Product;
import com.agrimarket.entity.User;
import com.agrimarket.enums.AccountStatus;
import com.agrimarket.enums.ProductCategory;
import com.agrimarket.enums.ProductStatus;
import com.agrimarket.enums.Role;
import com.agrimarket.exception.BadRequestException;
import com.agrimarket.exception.ResourceNotFoundException;
import com.agrimarket.mapper.ProductMapper;
import com.agrimarket.repository.CartItemRepository;
import com.agrimarket.repository.OrderItemRepository;
import com.agrimarket.repository.ProductRepository;
import com.agrimarket.repository.UserRepository;
import jakarta.persistence.criteria.CriteriaBuilder;
import jakarta.persistence.criteria.Expression;
import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.stream.Collectors;

@Service
public class ProductService {

    private final ProductRepository productRepository;
    private final UserRepository userRepository;
    private final OrderItemRepository orderItemRepository;
    private final CartItemRepository cartItemRepository;

    public ProductService(ProductRepository productRepository,
                          UserRepository userRepository,
                          OrderItemRepository orderItemRepository,
                          CartItemRepository cartItemRepository) {
        this.productRepository = productRepository;
        this.userRepository = userRepository;
        this.orderItemRepository = orderItemRepository;
        this.cartItemRepository = cartItemRepository;
    }

    // ------------------------------------------------------------------ public

    @Transactional(readOnly = true)
    public PageResponse<ProductCardResponse> publicSearch(String q,
                                                          ProductCategory category,
                                                          String location,
                                                          BigDecimal minPrice,
                                                          BigDecimal maxPrice,
                                                          Long farmerId,
                                                          String sort,
                                                          int page,
                                                          int size) {
        validatePriceRange(minPrice, maxPrice);
        Page<Product> result = productRepository.findAll(
                publicProductSpec(q, category, location, minPrice, maxPrice, farmerId),
                PageRequest.of(page, size, resolveSort(sort)));
        return PageResponse.from(result, ProductMapper::toCard);
    }

    @Transactional(readOnly = true)
    public ProductResponse publicGet(Long id) {
        Product product = productRepository.findPublicById(id)
                .orElseThrow(() -> new ResourceNotFoundException("PRODUCT_NOT_FOUND",
                        "Product not found."));
        return ProductMapper.toResponse(product);
    }

    @Transactional(readOnly = true)
    public List<FacetOption> categoryFacets() {
        Map<ProductCategory, Long> counts = productRepository.countVisibleByCategory().stream()
                .collect(Collectors.toMap(
                        ProductRepository.CategoryCount::getCategory,
                        ProductRepository.CategoryCount::getTotal));
        return counts.entrySet().stream()
                .sorted(Comparator.comparing(entry -> entry.getKey().ordinal()))
                .map(entry -> new FacetOption(
                        entry.getKey().name(),
                        entry.getKey().getLabel(),
                        entry.getValue()))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<FacetOption> locationFacets() {
        return productRepository.findVisibleLocations().stream()
                .map(row -> new FacetOption(row.getLocation(), row.getLocation(), row.getTotal()))
                .toList();
    }

    // ------------------------------------------------------------------ farmer

    @Transactional(readOnly = true)
    public PageResponse<ProductResponse> farmerProducts(Long farmerId,
                                                        String q,
                                                        ProductCategory category,
                                                        ProductStatus status,
                                                        int page,
                                                        int size) {
        Page<Product> result = productRepository.findAll(
                farmerProductSpec(farmerId, q, category, status),
                PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt")));
        return PageResponse.from(result, ProductMapper::toResponse);
    }

    @Transactional(readOnly = true)
    public ProductResponse farmerGet(Long farmerId, Long productId) {
        return ProductMapper.toResponse(requireOwnedProduct(farmerId, productId));
    }

    @Transactional
    public ProductResponse create(Long farmerId, ProductRequest request) {
        User farmer = userRepository.findById(farmerId)
                .filter(user -> user.getRole() == Role.FARMER)
                .orElseThrow(() -> new ResourceNotFoundException("FARMER_NOT_FOUND", "Farmer not found."));

        Product product = new Product();
        product.setFarmer(farmer);
        applyFields(product, request);
        product.setStatus(initialStatus(request.stockQuantity()));
        return ProductMapper.toResponse(productRepository.save(product));
    }

    @Transactional
    public ProductResponse update(Long farmerId, Long productId, ProductRequest request) {
        Product product = requireOwnedProduct(farmerId, productId);
        applyFields(product, request);
        if (product.getStatus() != ProductStatus.BLOCKED) {
            product.setStatus(stockStatus(request.stockQuantity()));
        }
        return ProductMapper.toResponse(productRepository.save(product));
    }

    @Transactional
    public ProductResponse updateStock(Long farmerId, Long productId, int stockQuantity) {
        Product product = requireOwnedProduct(farmerId, productId);
        product.setStockQuantity(stockQuantity);
        if (product.getStatus() != ProductStatus.BLOCKED) {
            product.setStatus(stockStatus(stockQuantity));
        }
        return ProductMapper.toResponse(productRepository.save(product));
    }

    /**
     * Hard-deletes a product that was never ordered; soft-deletes (BLOCKED +
     * deleted) once an order snapshot references it, so order history survives.
     */
    @Transactional
    public void delete(Long farmerId, Long productId) {
        Product product = requireOwnedProduct(farmerId, productId);
        cartItemRepository.deleteAllByProductId(productId);
        if (orderItemRepository.existsByProductId(productId)) {
            product.setDeleted(true);
            product.setStatus(ProductStatus.BLOCKED);
            productRepository.save(product);
        } else {
            productRepository.delete(product);
        }
    }

    // ------------------------------------------------------------------- admin

    @Transactional(readOnly = true)
    public PageResponse<ProductResponse> adminSearch(String q,
                                                     ProductCategory category,
                                                     Long farmerId,
                                                     ProductStatus status,
                                                     int page,
                                                     int size) {
        Page<Product> result = productRepository.findAll(
                adminProductSpec(q, category, farmerId, status),
                PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt")));
        return PageResponse.from(result, ProductMapper::toResponse);
    }

    @Transactional
    public ProductResponse adminUpdateStatus(Long productId, ProductStatus status) {
        if (status != ProductStatus.ACTIVE && status != ProductStatus.BLOCKED) {
            throw new BadRequestException("INVALID_STATUS", "status must be ACTIVE or BLOCKED.");
        }
        Product product = productRepository.findById(productId)
                .filter(candidate -> !candidate.isDeleted())
                .orElseThrow(() -> new ResourceNotFoundException("PRODUCT_NOT_FOUND", "Product not found."));

        if (status == ProductStatus.BLOCKED) {
            product.setStatus(ProductStatus.BLOCKED);
        } else {
            product.setStatus(stockStatus(product.getStockQuantity()));
        }
        return ProductMapper.toResponse(productRepository.save(product));
    }

    // ----------------------------------------------------------------- helpers

    private static Specification<Product> publicProductSpec(String q,
                                                            ProductCategory category,
                                                            String location,
                                                            BigDecimal minPrice,
                                                            BigDecimal maxPrice,
                                                            Long farmerId) {
        String search = trimToNull(q);
        String locationSearch = trimToNull(location);
        return (root, query, cb) -> {
            Join<Product, User> farmer = root.join("farmer");
            List<Predicate> filters = new ArrayList<>();
            filters.add(cb.isFalse(root.get("deleted")));
            filters.add(cb.equal(root.get("status"), ProductStatus.ACTIVE));
            filters.add(cb.equal(farmer.get("status"), AccountStatus.ACTIVE));

            if (category != null) {
                filters.add(cb.equal(root.get("category"), category));
            }
            if (locationSearch != null) {
                filters.add(containsIgnoreCase(cb, root.get("harvestLocation"), locationSearch));
            }
            if (farmerId != null) {
                filters.add(cb.equal(farmer.get("id"), farmerId));
            }
            if (minPrice != null) {
                filters.add(cb.greaterThanOrEqualTo(root.<BigDecimal>get("pricePerUnit"), minPrice));
            }
            if (maxPrice != null) {
                filters.add(cb.lessThanOrEqualTo(root.<BigDecimal>get("pricePerUnit"), maxPrice));
            }
            if (search != null) {
                filters.add(cb.or(
                        containsIgnoreCase(cb, root.get("title"), search),
                        containsIgnoreCase(cb, root.get("description"), search),
                        containsIgnoreCase(cb, root.get("harvestLocation"), search)));
            }
            return cb.and(filters.toArray(Predicate[]::new));
        };
    }

    private static Specification<Product> farmerProductSpec(Long farmerId,
                                                            String q,
                                                            ProductCategory category,
                                                            ProductStatus status) {
        String search = trimToNull(q);
        return (root, query, cb) -> {
            List<Predicate> filters = new ArrayList<>();
            filters.add(cb.equal(root.get("farmer").get("id"), farmerId));
            filters.add(cb.isFalse(root.get("deleted")));

            if (status != null) {
                filters.add(cb.equal(root.get("status"), status));
            }
            if (category != null) {
                filters.add(cb.equal(root.get("category"), category));
            }
            if (search != null) {
                filters.add(cb.or(
                        containsIgnoreCase(cb, root.get("title"), search),
                        containsIgnoreCase(cb, root.get("description"), search)));
            }
            return cb.and(filters.toArray(Predicate[]::new));
        };
    }

    private static Specification<Product> adminProductSpec(String q,
                                                           ProductCategory category,
                                                           Long farmerId,
                                                           ProductStatus status) {
        String search = trimToNull(q);
        return (root, query, cb) -> {
            Join<Product, User> farmer = root.join("farmer");
            List<Predicate> filters = new ArrayList<>();
            filters.add(cb.isFalse(root.get("deleted")));

            if (status != null) {
                filters.add(cb.equal(root.get("status"), status));
            }
            if (category != null) {
                filters.add(cb.equal(root.get("category"), category));
            }
            if (farmerId != null) {
                filters.add(cb.equal(farmer.get("id"), farmerId));
            }
            if (search != null) {
                filters.add(cb.or(
                        containsIgnoreCase(cb, root.get("title"), search),
                        containsIgnoreCase(cb, farmer.get("name"), search)));
            }
            return cb.and(filters.toArray(Predicate[]::new));
        };
    }

    private static Predicate containsIgnoreCase(CriteriaBuilder cb,
                                                Expression<String> value,
                                                String search) {
        return cb.like(cb.lower(value), likePattern(search));
    }

    private static String likePattern(String value) {
        return "%" + value.toLowerCase(Locale.ROOT) + "%";
    }

    private Product requireOwnedProduct(Long farmerId, Long productId) {
        return productRepository.findByIdAndFarmerIdAndDeletedFalse(productId, farmerId)
                .orElseThrow(() -> new ResourceNotFoundException("PRODUCT_NOT_FOUND", "Product not found."));
    }

    private static void applyFields(Product product, ProductRequest request) {
        product.setTitle(request.title().trim());
        product.setDescription(trimToNull(request.description()));
        product.setCategory(request.category());
        product.setPricePerUnit(request.pricePerUnit());
        product.setUnit(request.unit());
        product.setStockQuantity(request.stockQuantity());
        product.setHarvestLocation(request.harvestLocation().trim());
        product.setImageUrl(trimToNull(request.imageUrl()));
    }

    private static ProductStatus initialStatus(int stockQuantity) {
        return stockQuantity == 0 ? ProductStatus.OUT_OF_STOCK : ProductStatus.ACTIVE;
    }

    static ProductStatus stockStatus(int stockQuantity) {
        return stockQuantity == 0 ? ProductStatus.OUT_OF_STOCK : ProductStatus.ACTIVE;
    }

    private static void validatePriceRange(BigDecimal minPrice, BigDecimal maxPrice) {
        if (minPrice != null && minPrice.signum() < 0) {
            throw new BadRequestException("INVALID_PRICE_RANGE", "minPrice cannot be negative.");
        }
        if (maxPrice != null && maxPrice.signum() < 0) {
            throw new BadRequestException("INVALID_PRICE_RANGE", "maxPrice cannot be negative.");
        }
        if (minPrice != null && maxPrice != null && minPrice.compareTo(maxPrice) > 0) {
            throw new BadRequestException("INVALID_PRICE_RANGE", "minPrice cannot exceed maxPrice.");
        }
    }

    private static Sort resolveSort(String sort) {
        if (sort == null || sort.isBlank() || sort.equalsIgnoreCase("newest")) {
            return Sort.by(Sort.Direction.DESC, "createdAt");
        }
        return switch (sort.toLowerCase(Locale.ROOT)) {
            case "price_asc" -> Sort.by(Sort.Direction.ASC, "pricePerUnit");
            case "price_desc" -> Sort.by(Sort.Direction.DESC, "pricePerUnit");
            case "title" -> Sort.by(Sort.Direction.ASC, "title");
            default -> throw new BadRequestException("INVALID_SORT",
                    "sort must be one of newest, price_asc, price_desc, title.");
        };
    }

    private static String trimToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
