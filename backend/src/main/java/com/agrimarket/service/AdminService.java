package com.agrimarket.service;

import com.agrimarket.dto.admin.AdminUpdateUserRequest;
import com.agrimarket.dto.admin.AdminUserResponse;
import com.agrimarket.dto.admin.DashboardResponse;
import com.agrimarket.dto.admin.UserStatusRequest;
import com.agrimarket.dto.auth.UserSummary;
import com.agrimarket.dto.common.PageResponse;
import com.agrimarket.dto.order.OrderResponse;
import com.agrimarket.entity.User;
import com.agrimarket.enums.AccountStatus;
import com.agrimarket.enums.OrderStatus;
import com.agrimarket.enums.PaymentStatus;
import com.agrimarket.enums.PayoutStatus;
import com.agrimarket.enums.ProductStatus;
import com.agrimarket.enums.Role;
import com.agrimarket.exception.BadRequestException;
import com.agrimarket.exception.ConflictException;
import com.agrimarket.exception.ResourceNotFoundException;
import com.agrimarket.mapper.AdminMapper;
import com.agrimarket.mapper.OrderMapper;
import com.agrimarket.mapper.UserMapper;
import com.agrimarket.repository.OrderRepository;
import com.agrimarket.repository.ProductRepository;
import com.agrimarket.repository.UserRepository;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.EnumMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

@Service
public class AdminService {

    private final UserRepository userRepository;
    private final ProductRepository productRepository;
    private final OrderRepository orderRepository;

    public AdminService(UserRepository userRepository,
                        ProductRepository productRepository,
                        OrderRepository orderRepository) {
        this.userRepository = userRepository;
        this.productRepository = productRepository;
        this.orderRepository = orderRepository;
    }

    // -------------------------------------------------------------- dashboard

    @Transactional(readOnly = true)
    public DashboardResponse dashboard() {
        Map<OrderStatus, Long> byStatus = new EnumMap<>(OrderStatus.class);
        for (OrderStatus status : OrderStatus.values()) {
            byStatus.put(status, 0L);
        }
        orderRepository.countGroupedByStatus()
                .forEach(row -> byStatus.put(row.getStatus(), row.getTotal()));

        BigDecimal revenue = orderRepository.sumTotalAmountByStatus(OrderStatus.DELIVERED);
        BigDecimal pendingFarmerPayouts = orderRepository.sumPayoutsByPaymentAndPayoutStatus(
                "RAZORPAY", PaymentStatus.PAID, PayoutStatus.PENDING_SETTLEMENT);
        List<OrderResponse> recentOrders = orderRepository.findTop5ByOrderByCreatedAtDesc().stream()
                .map(order -> OrderMapper.toResponse(order, null))
                .toList();
        List<UserSummary> recentUsers = userRepository.findTop5ByOrderByCreatedAtDesc().stream()
                .map(UserMapper::toSummary)
                .toList();

        return new DashboardResponse(
                userRepository.count(),
                userRepository.countByRole(Role.FARMER),
                userRepository.countByRole(Role.BUYER),
                userRepository.countByRole(Role.ADMIN),
                productRepository.countByDeletedFalse(),
                productRepository.countByDeletedFalseAndStatus(ProductStatus.ACTIVE),
                productRepository.countByDeletedFalseAndStatus(ProductStatus.BLOCKED),
                productRepository.countByDeletedFalseAndStatus(ProductStatus.OUT_OF_STOCK),
                orderRepository.count(),
                orderRepository.countByPaymentMethod("COD"),
                orderRepository.countByPaymentMethod("RAZORPAY"),
                pendingFarmerPayouts == null ? BigDecimal.ZERO : pendingFarmerPayouts,
                byStatus,
                revenue == null ? new BigDecimal("0.00") : revenue,
                recentOrders,
                recentUsers);
    }

    // ------------------------------------------------------------------ users

    @Transactional(readOnly = true)
    public PageResponse<AdminUserResponse> searchUsers(Role role,
                                                       AccountStatus status,
                                                       String q,
                                                       int page,
                                                       int size) {
        Page<User> result = userRepository.findAll(
                userSpec(role, status, q),
                PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt", "id")));
        return PageResponse.from(result, user -> AdminMapper.toResponse(user, null, null));
    }

    private static Specification<User> userSpec(Role role, AccountStatus status, String q) {
        String search = trimToNull(q);
        return (root, query, cb) -> {
            List<Predicate> filters = new ArrayList<>();
            if (role != null) {
                filters.add(cb.equal(root.get("role"), role));
            }
            if (status != null) {
                filters.add(cb.equal(root.get("status"), status));
            }
            if (search != null) {
                String pattern = "%" + search.toLowerCase(Locale.ROOT) + "%";
                filters.add(cb.or(
                        cb.like(cb.lower(root.get("name")), pattern),
                        cb.like(cb.lower(root.get("email")), pattern)));
            }
            return cb.and(filters.toArray(Predicate[]::new));
        };
    }

    @Transactional(readOnly = true)
    public AdminUserResponse getUser(Long userId) {
        return detail(requireUser(userId));
    }

    @Transactional
    public AdminUserResponse updateUserStatus(Long adminId, Long userId, UserStatusRequest request) {
        if (request.status() != AccountStatus.ACTIVE && request.status() != AccountStatus.BLOCKED) {
            throw new BadRequestException("INVALID_STATUS", "status must be ACTIVE or BLOCKED.");
        }
        User user = requireUser(userId);
        assertNotSelfAction(adminId, userId, request.status());
        user.setStatus(request.status());
        return detail(userRepository.save(user));
    }

    @Transactional
    public AdminUserResponse updateUser(Long userId, AdminUpdateUserRequest request) {
        User user = requireUser(userId);

        if (request.name() != null) {
            String name = request.name().trim();
            if (name.isEmpty()) {
                throw new BadRequestException("INVALID_NAME", "name cannot be blank.");
            }
            user.setName(name);
        }
        if (request.phone() != null) {
            user.setPhone(trimToNull(request.phone()));
        }
        if (request.farmName() != null) {
            user.setFarmName(trimToNull(request.farmName()));
        }
        if (request.city() != null) {
            user.setCity(trimToNull(request.city()));
        }
        return detail(userRepository.save(user));
    }

    /** Accounts are never hard-deleted: their order history must survive. */
    @Transactional
    public void blockUser(Long adminId, Long userId) {
        User user = requireUser(userId);
        assertNotSelfAction(adminId, userId, AccountStatus.BLOCKED);
        user.setStatus(AccountStatus.BLOCKED);
        userRepository.save(user);
    }

    private AdminUserResponse detail(User user) {
        Long productCount = null;
        Long orderCount = null;
        switch (user.getRole()) {
            case FARMER -> {
                productCount = productRepository.countByFarmerIdAndDeletedFalse(user.getId());
                orderCount = orderRepository.countByFarmerId(user.getId());
            }
            case BUYER -> orderCount = orderRepository.countByBuyerId(user.getId());
            case ADMIN -> {
                productCount = 0L;
                orderCount = 0L;
            }
        }
        return AdminMapper.toResponse(user, productCount, orderCount);
    }

    private User requireUser(Long userId) {
        return userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("USER_NOT_FOUND", "User not found."));
    }

    private static void assertNotSelfAction(Long adminId, Long userId, AccountStatus requested) {
        if (requested == AccountStatus.BLOCKED && adminId.equals(userId)) {
            throw new ConflictException("SELF_ACTION_FORBIDDEN",
                    "You cannot block your own administrator account.");
        }
    }

    private static String trimToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
