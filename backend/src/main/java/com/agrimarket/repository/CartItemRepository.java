package com.agrimarket.repository;

import com.agrimarket.entity.CartItem;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface CartItemRepository extends JpaRepository<CartItem, Long> {

    @Query("""
            select c from CartItem c
            join fetch c.product p
            join fetch p.farmer
            where c.buyer.id = :buyerId
            order by c.createdAt asc
            """)
    List<CartItem> findAllDetailedByBuyerId(@Param("buyerId") Long buyerId);

    Optional<CartItem> findByBuyerIdAndProductId(Long buyerId, Long productId);

    Optional<CartItem> findByIdAndBuyerId(Long id, Long buyerId);

    @Modifying
    @Query("delete from CartItem c where c.product.id = :productId")
    int deleteAllByProductId(@Param("productId") Long productId);

    @Modifying
    @Query("delete from CartItem c where c.buyer.id = :buyerId")
    int deleteAllByBuyerId(@Param("buyerId") Long buyerId);
}
