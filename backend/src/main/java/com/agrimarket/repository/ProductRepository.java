package com.agrimarket.repository;

import com.agrimarket.entity.Product;
import com.agrimarket.enums.AccountStatus;
import com.agrimarket.enums.ProductCategory;
import com.agrimarket.enums.ProductStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

/**
 * All public-facing queries require an ACTIVE product from an ACTIVE farmer.
 * Blocked and out-of-stock products stay visible to their owner and to admins.
 */
public interface ProductRepository extends JpaRepository<Product, Long> {

    @Query("""
            select p from Product p join p.farmer f
            where p.deleted = false
              and p.status = com.agrimarket.enums.ProductStatus.ACTIVE
              and f.status = com.agrimarket.enums.AccountStatus.ACTIVE
              and (:category is null or p.category = :category)
              and (:location is null or lower(p.harvestLocation) like lower(concat('%', :location, '%')))
              and (:farmerId is null or f.id = :farmerId)
              and (:minPrice is null or p.pricePerUnit >= :minPrice)
              and (:maxPrice is null or p.pricePerUnit <= :maxPrice)
              and (:q is null
                   or lower(p.title) like lower(concat('%', :q, '%'))
                   or lower(coalesce(p.description, '')) like lower(concat('%', :q, '%'))
                   or lower(p.harvestLocation) like lower(concat('%', :q, '%')))
            """)
    Page<Product> searchPublic(@Param("q") String q,
                               @Param("category") ProductCategory category,
                               @Param("location") String location,
                               @Param("minPrice") BigDecimal minPrice,
                               @Param("maxPrice") BigDecimal maxPrice,
                               @Param("farmerId") Long farmerId,
                               Pageable pageable);

    @Query("""
            select p from Product p join fetch p.farmer f
            where p.id = :id
              and p.deleted = false
              and p.status = com.agrimarket.enums.ProductStatus.ACTIVE
              and f.status = com.agrimarket.enums.AccountStatus.ACTIVE
            """)
    Optional<Product> findPublicById(@Param("id") Long id);

    @Query("""
            select p from Product p
            where p.farmer.id = :farmerId
              and p.deleted = false
              and (:status is null or p.status = :status)
              and (:category is null or p.category = :category)
              and (:q is null
                   or lower(p.title) like lower(concat('%', :q, '%'))
                   or lower(coalesce(p.description, '')) like lower(concat('%', :q, '%')))
            """)
    Page<Product> searchForFarmer(@Param("farmerId") Long farmerId,
                                  @Param("status") ProductStatus status,
                                  @Param("category") ProductCategory category,
                                  @Param("q") String q,
                                  Pageable pageable);

    @Query("""
            select p from Product p join p.farmer f
            where p.deleted = false
              and (:status is null or p.status = :status)
              and (:category is null or p.category = :category)
              and (:farmerId is null or f.id = :farmerId)
              and (:q is null
                   or lower(p.title) like lower(concat('%', :q, '%'))
                   or lower(f.name) like lower(concat('%', :q, '%')))
            """)
    Page<Product> searchForAdmin(@Param("status") ProductStatus status,
                                 @Param("category") ProductCategory category,
                                 @Param("farmerId") Long farmerId,
                                 @Param("q") String q,
                                 Pageable pageable);

    Optional<Product> findByIdAndFarmerIdAndDeletedFalse(Long id, Long farmerId);

    long countByDeletedFalse();

    long countByDeletedFalseAndStatus(ProductStatus status);

    long countByFarmerIdAndDeletedFalse(Long farmerId);

    long countByFarmerIdAndDeletedFalseAndStatus(Long farmerId, ProductStatus status);

    /** True when at least one historical order references this product. */
    boolean existsByIdAndDeletedFalse(Long id);

    @Query("""
            select p.category as category, count(p) as total
            from Product p join p.farmer f
            where p.deleted = false
              and p.status = com.agrimarket.enums.ProductStatus.ACTIVE
              and f.status = com.agrimarket.enums.AccountStatus.ACTIVE
            group by p.category
            """)
    List<CategoryCount> countVisibleByCategory();

    @Query("""
            select p.harvestLocation as location, count(p) as total
            from Product p join p.farmer f
            where p.deleted = false
              and p.status = com.agrimarket.enums.ProductStatus.ACTIVE
              and f.status = com.agrimarket.enums.AccountStatus.ACTIVE
            group by p.harvestLocation
            order by p.harvestLocation
            """)
    List<LocationCount> findVisibleLocations();

    interface CategoryCount {
        ProductCategory getCategory();

        long getTotal();
    }

    interface LocationCount {
        String getLocation();

        long getTotal();
    }
}
