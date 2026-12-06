package com.agrimarket.service;

import com.agrimarket.dto.common.PageResponse;
import com.agrimarket.dto.order.CancelOrderRequest;
import com.agrimarket.dto.order.CheckoutRequest;
import com.agrimarket.dto.order.CheckoutResponse;
import com.agrimarket.dto.order.FarmerDashboardResponse;
import com.agrimarket.dto.order.OrderResponse;
import com.agrimarket.dto.order.OrderStatusUpdateRequest;
import com.agrimarket.entity.CartItem;
import com.agrimarket.entity.Order;
import com.agrimarket.entity.OrderItem;
import com.agrimarket.entity.OrderStatusHistory;
import com.agrimarket.entity.Product;
import com.agrimarket.entity.User;
import com.agrimarket.enums.AccountStatus;
import com.agrimarket.enums.OrderStatus;
import com.agrimarket.enums.PaymentStatus;
import com.agrimarket.enums.PayoutStatus;
import com.agrimarket.enums.ProductStatus;
import com.agrimarket.exception.BadRequestException;
import com.agrimarket.exception.ConflictException;
import com.agrimarket.exception.InvalidStatusTransitionException;
import com.agrimarket.exception.ResourceNotFoundException;
import com.agrimarket.mapper.OrderMapper;
import com.agrimarket.repository.CartItemRepository;
import com.agrimarket.repository.OrderRepository;
import com.agrimarket.repository.OrderStatusHistoryRepository;
import com.agrimarket.repository.ProductRepository;
import com.agrimarket.repository.UserRepository;
import jakarta.persistence.criteria.Predicate;
import org.springframework.dao.OptimisticLockingFailureException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ThreadLocalRandom;

@Service
public class OrderService {

    private static final DateTimeFormatter DAY = DateTimeFormatter
            .ofPattern("yyyyMMdd")
            .withZone(ZoneOffset.UTC);
    private static final char[] CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789".toCharArray();
    private static final BigDecimal ZERO = new BigDecimal("0.00");
    private static final int MAX_CHECKOUT_ATTEMPTS = 3;

    private final OrderRepository orderRepository;
    private final OrderStatusHistoryRepository historyRepository;
    private final CartItemRepository cartItemRepository;
    private final UserRepository userRepository;
    private final ProductRepository productRepository;
    private final TransactionTemplate transactionTemplate;

    public OrderService(OrderRepository orderRepository,
                        OrderStatusHistoryRepository historyRepository,
                        CartItemRepository cartItemRepository,
                        UserRepository userRepository,
                        ProductRepository productRepository,
                        TransactionTemplate transactionTemplate) {
        this.orderRepository = orderRepository;
        this.historyRepository = historyRepository;
        this.cartItemRepository = cartItemRepository;
        this.userRepository = userRepository;
        this.productRepository = productRepository;
        this.transactionTemplate = transactionTemplate;
    }

    // ---------------------------------------------------------------- checkout

    /**
     * Each attempt runs in its own transaction. Two buyers competing for the
     * last unit both pass the stock check, but the optimistic {@code @Version}
     * on Product makes one commit fail; that attempt rolls back (cart intact)
     * and is retried with fresh prices and stock.
     */
    public CheckoutResponse checkout(Long buyerId, CheckoutRequest request) {
        for (int attempt = 1; attempt <= MAX_CHECKOUT_ATTEMPTS; attempt++) {
            try {
                return transactionTemplate.execute(status -> doCheckout(buyerId, request, "COD", true));
            } catch (OptimisticLockingFailureException ex) {
                if (attempt == MAX_CHECKOUT_ATTEMPTS) {
                    throw new ConflictException("STOCK_CONFLICT",
                            "Stock changed while placing your order. Please review your cart and try again.");
                }
            }
        }
        throw new IllegalStateException("Checkout retry loop exhausted");
    }

    public CheckoutResponse createOnlineCheckout(Long buyerId, CheckoutRequest request) {
        return transactionTemplate.execute(status -> doCheckout(buyerId, request, "RAZORPAY", false));
    }

    @Transactional
    public void attachRazorpayOrderId(Long buyerId, String checkoutGroupId, String razorpayOrderId) {
        List<Order> orders = orderRepository.findAllByCheckoutGroupIdAndBuyerIdOrderByIdAsc(checkoutGroupId, buyerId);
        if (orders.isEmpty() || orders.stream().anyMatch(order ->
                order.getPaymentStatus() != PaymentStatus.PENDING || order.getRazorpayOrderId() != null)) {
            throw new ConflictException("CHECKOUT_EXPIRED", "This checkout is no longer available.");
        }
        orders.forEach(order -> order.setRazorpayOrderId(razorpayOrderId));
        orderRepository.saveAll(orders);
    }

    @Transactional
    public CheckoutResponse completeOnlinePayment(Long buyerId,
                                                  String checkoutGroupId,
                                                  String razorpayOrderId,
                                                  String razorpayPaymentId,
                                                  String razorpaySignature) {
        List<Order> orders = orderRepository.findAllByCheckoutGroupIdAndBuyerIdOrderByIdAsc(checkoutGroupId, buyerId);
        if (orders.isEmpty() || orders.stream().anyMatch(order ->
                !razorpayOrderId.equals(order.getRazorpayOrderId()))) {
            throw new ConflictException("PAYMENT_ORDER_MISMATCH", "Payment does not match this checkout.");
        }

        boolean alreadyPaid = orders.stream().allMatch(order ->
                order.getPaymentStatus() == PaymentStatus.PAID
                        && razorpayPaymentId.equals(order.getRazorpayPaymentId()));
        if (alreadyPaid) {
            return checkoutResponse(orders, checkoutGroupId);
        }
        if (orders.stream().anyMatch(order -> order.getPaymentStatus() != PaymentStatus.PENDING
                || order.getStatus() != OrderStatus.PENDING)) {
            throw new ConflictException("CHECKOUT_EXPIRED", "This checkout is no longer available.");
        }

        for (Order order : orders) {
            for (OrderItem item : order.getItems()) {
                Product product = item.getProduct();
                if (!isPurchasable(product) || item.getQuantity() > product.getStockQuantity()) {
                    throw new ConflictException("STOCK_CONFLICT",
                            "Stock changed while payment was processing. Contact support with your payment reference.");
                }
            }
        }
        for (Order order : orders) {
            for (OrderItem item : order.getItems()) {
                decrementStock(item.getProduct(), item.getQuantity());
            }
            order.setStockDeducted(true);
            order.setPaymentStatus(PaymentStatus.PAID);
            order.setPayoutStatus(PayoutStatus.PENDING_SETTLEMENT);
            order.setRazorpayPaymentId(razorpayPaymentId);
            order.setRazorpaySignature(razorpaySignature);
        }

        orderRepository.saveAll(orders);
        orderRepository.flush();
        cartItemRepository.deleteAllByBuyerId(buyerId);
        return checkoutResponse(orders, checkoutGroupId);
    }

    private CheckoutResponse doCheckout(Long buyerId, CheckoutRequest request, String paymentMethod,
                                        boolean deductStock) {
        List<CartItem> cart = cartItemRepository.findAllDetailedByBuyerId(buyerId);
        if (cart.isEmpty()) {
            throw new BadRequestException("CART_EMPTY", "Your cart is empty.");
        }

        Map<Long, List<CartItem>> byFarmer = new LinkedHashMap<>();
        for (CartItem cartItem : cart) {
            Product product = cartItem.getProduct();
            if (!isPurchasable(product)) {
                throw new ConflictException("PRODUCT_UNAVAILABLE",
                        "\"" + product.getTitle() + "\" is no longer available.");
            }
            if (cartItem.getQuantity() > product.getStockQuantity()) {
                throw new ConflictException("STOCK_CONFLICT",
                        "Only " + product.getStockQuantity() + " of \"" + product.getTitle() + "\" available.");
            }
            byFarmer.computeIfAbsent(product.getFarmer().getId(), key -> new ArrayList<>()).add(cartItem);
        }

        User buyer = userRepository.findById(buyerId)
                .orElseThrow(() -> new ResourceNotFoundException("BUYER_NOT_FOUND", "Buyer not found."));

        String checkoutGroupId = UUID.randomUUID().toString();
        Instant placedAt = Instant.now();
        List<Order> orders = new ArrayList<>();

        for (Map.Entry<Long, List<CartItem>> group : byFarmer.entrySet()) {
            List<CartItem> lines = group.getValue();
            User farmer = lines.get(0).getProduct().getFarmer();

            Order order = new Order();
            order.setOrderNumber(nextOrderNumber(placedAt));
            order.setCheckoutGroupId(checkoutGroupId);
            order.setBuyer(buyer);
            order.setFarmer(farmer);
            order.setStatus(OrderStatus.PENDING);
            order.setPaymentMethod(paymentMethod);
            order.setPaymentStatus(PaymentStatus.PENDING);
            order.setPayoutStatus(PayoutStatus.NOT_APPLICABLE);
            order.setDeliveryAddress(request.deliveryAddress().trim());
            order.setDeliveryPhone(request.deliveryPhone().trim());
            order.setDeliveryNotes(trimToNull(request.deliveryNotes()));
            order.setPlacedAt(placedAt);

            BigDecimal subtotal = ZERO;
            for (CartItem cartItem : lines) {
                Product product = cartItem.getProduct();
                int quantity = cartItem.getQuantity();
                BigDecimal lineTotal = product.getPricePerUnit()
                        .multiply(BigDecimal.valueOf(quantity))
                        .setScale(2, RoundingMode.HALF_UP);

                OrderItem item = new OrderItem();
                item.setProduct(product);
                item.setProductTitle(product.getTitle());
                item.setUnitPrice(product.getPricePerUnit());
                item.setUnit(product.getUnit());
                item.setQuantity(quantity);
                item.setLineTotal(lineTotal);
                order.addItem(item);

                subtotal = subtotal.add(lineTotal);
                if (deductStock) {
                    decrementStock(product, quantity);
                }
            }

            subtotal = subtotal.setScale(2, RoundingMode.HALF_UP);
            BigDecimal deliveryFee = BigDecimal.ZERO.setScale(2);
            order.setSubtotal(subtotal);
            order.setDeliveryFee(deliveryFee);
            order.setTotalAmount(subtotal.add(deliveryFee));
            order.setStockDeducted(deductStock);

            Order saved = orderRepository.save(order);
            historyRepository.save(history(saved, null, OrderStatus.PENDING, buyer, "Order placed"));
            orders.add(saved);
        }

        if (deductStock) {
            // Fail inside the retryable transaction if another buyer won a version race.
            orderRepository.flush();
            cartItemRepository.deleteAll(cart);
        }
        return checkoutResponse(orders, checkoutGroupId);
    }

    private static CheckoutResponse checkoutResponse(List<Order> orders, String checkoutGroupId) {
        List<OrderResponse> responses = orders.stream()
                .map(order -> OrderMapper.toResponse(order, null))
                .toList();
        return new CheckoutResponse(responses, checkoutGroupId);
    }

    // ------------------------------------------------------------------ buyer

    @Transactional(readOnly = true)
    public PageResponse<OrderResponse> buyerOrders(Long buyerId, OrderStatus status, String q, int page, int size) {
        Page<Order> result = orderRepository.findAll(
                orderSpec(buyerId, null, status, q, null, null),
                pageRequest(page, size));
        return toOrderPage(result);
    }

    @Transactional(readOnly = true)
    public OrderResponse buyerOrder(Long buyerId, Long orderId) {
        Order order = orderRepository.findByIdAndBuyerId(orderId, buyerId)
                .orElseThrow(() -> new ResourceNotFoundException("ORDER_NOT_FOUND", "Order not found."));
        return detail(order);
    }

    @Transactional
    public OrderResponse cancelByBuyer(Long buyerId, Long orderId, CancelOrderRequest request) {
        Order order = orderRepository.findByIdAndBuyerId(orderId, buyerId)
                .orElseThrow(() -> new ResourceNotFoundException("ORDER_NOT_FOUND", "Order not found."));
        if (order.getStatus() != OrderStatus.PENDING) {
            throw new InvalidStatusTransitionException("Only a PENDING order can be cancelled.");
        }
        User buyer = order.getBuyer();
        String note = trimToNull(request == null ? null : request.reason());
        return transition(order, OrderStatus.CANCELLED, buyer,
                note == null ? "Cancelled by buyer" : "Cancelled by buyer: " + note);
    }

    // ----------------------------------------------------------------- farmer

    @Transactional(readOnly = true)
    public PageResponse<OrderResponse> farmerOrders(Long farmerId,
                                                    OrderStatus status,
                                                    String q,
                                                    Instant from,
                                                    Instant to,
                                                    int page,
                                                    int size) {
        Page<Order> result = orderRepository.findAll(
                orderSpec(null, farmerId, status, q, from, to),
                pageRequest(page, size));
        return toOrderPage(result);
    }

    @Transactional(readOnly = true)
    public OrderResponse farmerOrder(Long farmerId, Long orderId) {
        Order order = orderRepository.findByIdAndFarmerId(orderId, farmerId)
                .orElseThrow(() -> new ResourceNotFoundException("ORDER_NOT_FOUND", "Order not found."));
        return detail(order);
    }

    @Transactional
    public OrderResponse farmerUpdateStatus(Long farmerId, Long orderId, OrderStatusUpdateRequest request) {
        Order order = orderRepository.findByIdAndFarmerId(orderId, farmerId)
                .orElseThrow(() -> new ResourceNotFoundException("ORDER_NOT_FOUND", "Order not found."));
        ensurePaidBeforeProgress(order, request.status());
        if (!isAllowedForSeller(order.getStatus(), request.status())) {
            throw illegalTransition(order.getStatus(), request.status());
        }
        return transition(order, request.status(), order.getFarmer(), request.note());
    }

    @Transactional
    public OrderResponse remindAdminOfPayout(Long farmerId, Long orderId) {
        Order order = orderRepository.findByIdAndFarmerId(orderId, farmerId)
                .orElseThrow(() -> new ResourceNotFoundException("ORDER_NOT_FOUND", "Order not found."));
        if (!"RAZORPAY".equals(order.getPaymentMethod())
                || order.getPaymentStatus() != PaymentStatus.PAID
                || order.getPayoutStatus() != PayoutStatus.PENDING_SETTLEMENT) {
            throw new ConflictException(
                    "PAYOUT_REMINDER_NOT_AVAILABLE",
                    "Only online paid orders awaiting farmer settlement can be reminded.");
        }
        order.setPayoutReminderAt(Instant.now());
        orderRepository.save(order);
        return detail(order);
    }

    @Transactional(readOnly = true)
    public FarmerDashboardResponse farmerDashboard(Long farmerId) {
        BigDecimal revenue = orderRepository
                .sumTotalAmountByFarmerAndStatus(farmerId, OrderStatus.DELIVERED);
        long unsettledOnlinePaymentCount = orderRepository.countByFarmerIdAndPaymentMethodAndPaymentStatusAndPayoutStatus(
                farmerId, "RAZORPAY", PaymentStatus.PAID, PayoutStatus.PENDING_SETTLEMENT);
        BigDecimal unsettledOnlinePaymentAmount = orderRepository.sumFarmerPayoutsByPaymentAndPayoutStatus(
                farmerId, "RAZORPAY", PaymentStatus.PAID, PayoutStatus.PENDING_SETTLEMENT);
        return new FarmerDashboardResponse(
                productRepository.countByFarmerIdAndDeletedFalseAndStatus(farmerId, ProductStatus.ACTIVE),
                productRepository.countByFarmerIdAndDeletedFalse(farmerId),
                orderRepository.countByFarmerId(farmerId),
                orderRepository.countByFarmerIdAndStatus(farmerId, OrderStatus.PENDING),
                orderRepository.countByFarmerIdAndStatus(farmerId, OrderStatus.DELIVERED),
                revenue == null ? ZERO : revenue,
                unsettledOnlinePaymentCount,
                unsettledOnlinePaymentAmount == null ? ZERO : unsettledOnlinePaymentAmount);
    }

    // ------------------------------------------------------------------ admin

    @Transactional(readOnly = true)
    public PageResponse<OrderResponse> adminOrders(OrderStatus status,
                                                   Long farmerId,
                                                   Long buyerId,
                                                   String q,
                                                   Instant from,
                                                   Instant to,
                                                   int page,
                                                   int size) {
        Page<Order> result = orderRepository.findAll(
                orderSpec(buyerId, farmerId, status, q, from, to),
                pageRequest(page, size));
        return toOrderPage(result);
    }

    @Transactional(readOnly = true)
    public OrderResponse adminOrder(Long orderId) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("ORDER_NOT_FOUND", "Order not found."));
        return detail(order);
    }

    @Transactional
    public OrderResponse adminUpdateStatus(Long adminId, Long orderId, OrderStatusUpdateRequest request) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("ORDER_NOT_FOUND", "Order not found."));
        ensurePaidBeforeProgress(order, request.status());
        if (!isAllowedForSeller(order.getStatus(), request.status())) {
            throw illegalTransition(order.getStatus(), request.status());
        }
        User admin = userRepository.getReferenceById(adminId);
        return transition(order, request.status(), admin, request.note());
    }

    // --------------------------------------------------------------- internal

    private static PageRequest pageRequest(int page, int size) {
        return PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt", "id"));
    }

    /**
     * Only supplied filters become SQL predicates. This avoids binding untyped
     * nulls into PostgreSQL (which fails with "could not determine data type of
     * parameter") and returns every order when no filters are present, including
     * when the table is empty.
     */
    private static Specification<Order> orderSpec(Long buyerId,
                                                  Long farmerId,
                                                  OrderStatus status,
                                                  String q,
                                                  Instant from,
                                                  Instant to) {
        String search = trimToNull(q);
        return (root, query, cb) -> {
            List<Predicate> filters = new ArrayList<>();
            if (buyerId != null) {
                filters.add(cb.equal(root.get("buyer").get("id"), buyerId));
            }
            if (farmerId != null) {
                filters.add(cb.equal(root.get("farmer").get("id"), farmerId));
            }
            if (status != null) {
                filters.add(cb.equal(root.get("status"), status));
            }
            if (search != null) {
                filters.add(cb.like(
                        cb.lower(root.get("orderNumber")),
                        "%" + search.toLowerCase(Locale.ROOT) + "%"));
            }
            if (from != null) {
                filters.add(cb.greaterThanOrEqualTo(root.get("placedAt"), from));
            }
            if (to != null) {
                filters.add(cb.lessThanOrEqualTo(root.get("placedAt"), to));
            }
            return cb.and(filters.toArray(Predicate[]::new));
        };
    }

    /** Maps inside the read-only transaction so no lazy field leaks into JSON. */
    private PageResponse<OrderResponse> toOrderPage(Page<Order> page) {
        for (Order order : page.getContent()) {
            // buyer/farmer are fetched by the repository entity graph; items are
            // batch-loaded here while the session is still open.
            if (order.getBuyer() != null) {
                order.getBuyer().getId();
            }
            if (order.getFarmer() != null) {
                order.getFarmer().getId();
            }
            order.getItems().size();
        }
        return PageResponse.from(page, order -> OrderMapper.toResponse(order, null));
    }

    private OrderResponse detail(Order order) {
        return OrderMapper.toResponse(order,
                historyRepository.findByOrderIdOrderByCreatedAtAsc(order.getId()));
    }

    private OrderResponse transition(Order order, OrderStatus next, User actor, String note) {
        OrderStatus previous = order.getStatus();
        order.setStatus(next);
        if (next == OrderStatus.DELIVERED) {
            if (order.getDeliveredAt() == null) {
                order.setDeliveredAt(Instant.now());
            }
            order.setPaymentStatus(PaymentStatus.PAID);
        }
        if (next == OrderStatus.CANCELLED || next == OrderStatus.REJECTED) {
            restock(order);
        }
        orderRepository.save(order);
        historyRepository.save(history(order, previous, next, actor, trimToNull(note)));
        return detail(order);
    }

    private void decrementStock(Product product, int quantity) {
        int remaining = product.getStockQuantity() - quantity;
        if (remaining < 0) {
            throw new ConflictException("STOCK_CONFLICT",
                    "Only " + product.getStockQuantity() + " of \"" + product.getTitle() + "\" available.");
        }
        product.setStockQuantity(remaining);
        if (remaining == 0 && product.getStatus() == ProductStatus.ACTIVE) {
            product.setStatus(ProductStatus.OUT_OF_STOCK);
        }
    }

    private void restock(Order order) {
        if (!order.isStockDeducted()) {
            return;
        }
        for (OrderItem item : order.getItems()) {
            Product product = item.getProduct();
            int restored = product.getStockQuantity() + item.getQuantity();
            product.setStockQuantity(restored);
            if (!product.isDeleted()
                    && product.getStatus() == ProductStatus.OUT_OF_STOCK
                    && restored > 0) {
                product.setStatus(ProductStatus.ACTIVE);
            }
        }
        order.setStockDeducted(false);
    }

    private static boolean isPurchasable(Product product) {
        return !product.isDeleted()
                && product.getStatus() == ProductStatus.ACTIVE
                && product.getFarmer().getStatus() == AccountStatus.ACTIVE;
    }

    private static boolean isForward(OrderStatus current, OrderStatus next) {
        return switch (current) {
            case PENDING -> next == OrderStatus.CONFIRMED;
            case CONFIRMED -> next == OrderStatus.OUT_FOR_DELIVERY;
            case OUT_FOR_DELIVERY -> next == OrderStatus.DELIVERED;
            default -> false;
        };
    }

    private static boolean isAllowedForSeller(OrderStatus current, OrderStatus next) {
        if (isForward(current, next)) {
            return true;
        }
        if (next == OrderStatus.CANCELLED) {
            return current == OrderStatus.PENDING
                    || current == OrderStatus.CONFIRMED
                    || current == OrderStatus.OUT_FOR_DELIVERY;
        }
        if (next == OrderStatus.REJECTED) {
            return current == OrderStatus.PENDING || current == OrderStatus.CONFIRMED;
        }
        return false;
    }

    private static void ensurePaidBeforeProgress(Order order, OrderStatus next) {
        if ("RAZORPAY".equals(order.getPaymentMethod())
                && order.getPaymentStatus() != PaymentStatus.PAID
                && next != OrderStatus.CANCELLED) {
            throw new ConflictException("PAYMENT_PENDING",
                    "This online order cannot be processed until payment is verified.");
        }
    }

    private static InvalidStatusTransitionException illegalTransition(OrderStatus current, OrderStatus next) {
        return new InvalidStatusTransitionException(
                "Cannot change order status from " + current + " to " + next + ".");
    }

    private static OrderStatusHistory history(Order order,
                                              OrderStatus from,
                                              OrderStatus to,
                                              User actor,
                                              String note) {
        OrderStatusHistory entry = new OrderStatusHistory();
        entry.setOrder(order);
        entry.setFromStatus(from);
        entry.setToStatus(to);
        entry.setChangedBy(actor);
        entry.setNote(note);
        return entry;
    }

    private static String nextOrderNumber(Instant now) {
        ThreadLocalRandom random = ThreadLocalRandom.current();
        StringBuilder code = new StringBuilder(4);
        for (int i = 0; i < 4; i++) {
            code.append(CODE_ALPHABET[random.nextInt(CODE_ALPHABET.length)]);
        }
        return "AGM-" + DAY.format(now) + "-" + code;
    }

    private static String trimToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
