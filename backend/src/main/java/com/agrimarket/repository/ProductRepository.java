package com.agrimarket.repository;

import com.agrimarket.entity.Product;
import com.agrimarket.enums.ProductCategory;
import com.agrimarket.enums.ProductStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

/**
 * All public-facing queries require an ACTIVE product from an ACTIVE farmer.
 * Blocked and out-of-stock products stay visible to their owner and to admins.
 */
public interface ProductRepository extends JpaRepository<Product, Long>, JpaSpecificationExecutor<Product> {

    @Override
    @EntityGraph(attributePaths = "farmer")
    Page<Product> findAll(Specification<Product> spec, Pageable pageable);

    @Query("""
            select p from Product p join fetch p.farmer f
            where p.id = :id
              and p.deleted = false
              and p.status = com.agrimarket.enums.ProductStatus.ACTIVE
              and f.status = com.agrimarket.enums.AccountStatus.ACTIVE
            """)
    Optional<Product> findPublicById(@Param("id") Long id);

    Optional<Product> findByIdAndFarmerIdAndDeletedFalse(Long id, Long farmerId);

    List<Product> findAllByFarmerId(Long farmerId);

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
