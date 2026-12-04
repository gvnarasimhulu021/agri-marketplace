package com.agrimarket.repository;

import com.agrimarket.entity.Order;
import com.agrimarket.enums.OrderStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Optional;

public interface OrderRepository extends JpaRepository<Order, Long> {

    @EntityGraph(attributePaths = {"buyer", "farmer"})
    @Query("""
            select o from Order o
            where o.buyer.id = :buyerId
              and (:status is null or o.status = :status)
              and (:q is null or lower(o.orderNumber) like lower(concat('%', :q, '%')))
            """)
    Page<Order> searchForBuyer(@Param("buyerId") Long buyerId,
                               @Param("status") OrderStatus status,
                               @Param("q") String q,
                               Pageable pageable);

    @EntityGraph(attributePaths = {"buyer", "farmer"})
    @Query("""
            select o from Order o
            where o.farmer.id = :farmerId
              and (:status is null or o.status = :status)
              and (:q is null or lower(o.orderNumber) like lower(concat('%', :q, '%')))
              and (:from is null or o.placedAt >= :from)
              and (:to is null or o.placedAt <= :to)
            """)
    Page<Order> searchForFarmer(@Param("farmerId") Long farmerId,
                                @Param("status") OrderStatus status,
                                @Param("q") String q,
                                @Param("from") Instant from,
                                @Param("to") Instant to,
                                Pageable pageable);

    @EntityGraph(attributePaths = {"buyer", "farmer"})
    @Query("""
            select o from Order o
            where (:status is null or o.status = :status)
              and (:farmerId is null or o.farmer.id = :farmerId)
              and (:buyerId is null or o.buyer.id = :buyerId)
              and (:q is null or lower(o.orderNumber) like lower(concat('%', :q, '%')))
              and (:from is null or o.placedAt >= :from)
              and (:to is null or o.placedAt <= :to)
            """)
    Page<Order> searchForAdmin(@Param("status") OrderStatus status,
                               @Param("farmerId") Long farmerId,
                               @Param("buyerId") Long buyerId,
                               @Param("q") String q,
                               @Param("from") Instant from,
                               @Param("to") Instant to,
                               Pageable pageable);

    Optional<Order> findByIdAndBuyerId(Long id, Long buyerId);

    Optional<Order> findByIdAndFarmerId(Long id, Long farmerId);

    long countByBuyerId(Long buyerId);

    long countByFarmerId(Long farmerId);

    long countByFarmerIdAndStatus(Long farmerId, OrderStatus status);

    long countByPaymentMethod(String paymentMethod);

    @Query("select coalesce(sum(o.totalAmount), 0) from Order o where o.status = :status")
    BigDecimal sumTotalAmountByStatus(@Param("status") OrderStatus status);

    @Query("""
            select coalesce(sum(o.totalAmount), 0) from Order o
            where o.farmer.id = :farmerId and o.status = :status
            """)
    BigDecimal sumTotalAmountByFarmerAndStatus(@Param("farmerId") Long farmerId,
                                               @Param("status") OrderStatus status);

    @Query("select o.status as status, count(o) as total from Order o group by o.status")
    List<StatusCount> countGroupedByStatus();

    @EntityGraph(attributePaths = {"buyer", "farmer"})
    List<Order> findTop5ByOrderByCreatedAtDesc();

    interface StatusCount {
        OrderStatus getStatus();

        long getTotal();
    }
}
