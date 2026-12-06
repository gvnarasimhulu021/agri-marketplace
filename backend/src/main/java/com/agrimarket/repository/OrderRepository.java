package com.agrimarket.repository;

import com.agrimarket.entity.Order;
import com.agrimarket.enums.OrderStatus;
import com.agrimarket.enums.PaymentStatus;
import com.agrimarket.enums.PayoutStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

public interface OrderRepository extends JpaRepository<Order, Long>, JpaSpecificationExecutor<Order> {

    /**
     * Dynamic filters are built with {@link Specification}s in the service so no
     * optional parameter is ever sent to PostgreSQL as an untyped null. The
     * entity graph preloads buyer/farmer for the DTO mapping while pagination
     * and sorting remain database-side.
     */
    @Override
    @EntityGraph(attributePaths = {"buyer", "farmer"})
    Page<Order> findAll(Specification<Order> spec, Pageable pageable);

    Optional<Order> findByIdAndBuyerId(Long id, Long buyerId);

    Optional<Order> findByIdAndFarmerId(Long id, Long farmerId);

    @EntityGraph(attributePaths = {"buyer", "farmer"})
    List<Order> findAllByCheckoutGroupIdAndBuyerIdOrderByIdAsc(String checkoutGroupId, Long buyerId);

    @EntityGraph(attributePaths = {"buyer", "farmer"})
    List<Order> findAllByPaymentMethodAndPaymentStatusOrderByPlacedAtDesc(String paymentMethod,
                                                                          PaymentStatus paymentStatus);

    long countByBuyerId(Long buyerId);

    long countByFarmerId(Long farmerId);

    long countByFarmerIdAndStatus(Long farmerId, OrderStatus status);

    long countByPaymentMethod(String paymentMethod);

    long countByPaymentMethodAndPaymentStatusAndPayoutStatus(String paymentMethod,
                                                             PaymentStatus paymentStatus,
                                                             PayoutStatus payoutStatus);

    long countByFarmerIdAndPaymentMethodAndPaymentStatusAndPayoutStatus(Long farmerId,
                                                                       String paymentMethod,
                                                                       PaymentStatus paymentStatus,
                                                                       PayoutStatus payoutStatus);

    @Query("""
            select coalesce(sum(o.subtotal), 0) from Order o
            where o.paymentMethod = :paymentMethod
              and o.paymentStatus = :paymentStatus
              and o.payoutStatus = :payoutStatus
            """)
    BigDecimal sumPayoutsByPaymentAndPayoutStatus(@Param("paymentMethod") String paymentMethod,
                                                  @Param("paymentStatus") PaymentStatus paymentStatus,
                                                  @Param("payoutStatus") PayoutStatus payoutStatus);

    @Query("""
            select coalesce(sum(o.subtotal), 0) from Order o
            where o.farmer.id = :farmerId
              and o.paymentMethod = :paymentMethod
              and o.paymentStatus = :paymentStatus
              and o.payoutStatus = :payoutStatus
            """)
    BigDecimal sumFarmerPayoutsByPaymentAndPayoutStatus(@Param("farmerId") Long farmerId,
                                                        @Param("paymentMethod") String paymentMethod,
                                                        @Param("paymentStatus") PaymentStatus paymentStatus,
                                                        @Param("payoutStatus") PayoutStatus payoutStatus);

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
