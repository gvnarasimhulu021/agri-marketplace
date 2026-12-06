package com.agrimarket.service;

import com.agrimarket.dto.admin.SettlementOrderResponse;
import com.agrimarket.dto.admin.SettlementsResponse;
import com.agrimarket.entity.Order;
import com.agrimarket.enums.PayoutStatus;
import com.agrimarket.enums.PaymentStatus;
import com.agrimarket.exception.BadRequestException;
import com.agrimarket.exception.ConflictException;
import com.agrimarket.exception.ResourceNotFoundException;
import com.agrimarket.repository.OrderRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

@Service
public class SettlementService {

    private final OrderRepository orderRepository;

    public SettlementService(OrderRepository orderRepository) {
        this.orderRepository = orderRepository;
    }

    @Transactional(readOnly = true)
    public SettlementsResponse list(PayoutStatus filter) {
        List<Order> paidOrders = orderRepository.findAllByPaymentMethodAndPaymentStatusOrderByPlacedAtDesc(
                "RAZORPAY", PaymentStatus.PAID);
        BigDecimal totalCollected = paidOrders.stream()
                .map(Order::getTotalAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal pendingPayouts = sumByStatus(paidOrders, PayoutStatus.PENDING_SETTLEMENT);
        BigDecimal totalSettled = sumByStatus(paidOrders, PayoutStatus.SETTLED);
        List<SettlementOrderResponse> orders = paidOrders.stream()
                .filter(order -> filter == null || order.getPayoutStatus() == filter)
                .map(SettlementService::toResponse)
                .toList();
        return new SettlementsResponse(orders, totalCollected, pendingPayouts, totalSettled);
    }

    @Transactional(readOnly = true)
    public SettlementOrderResponse get(Long orderId) {
        Order order = orderRepository.findById(orderId)
                .filter(candidate -> "RAZORPAY".equals(candidate.getPaymentMethod())
                        && candidate.getPaymentStatus() == PaymentStatus.PAID)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "SETTLEMENT_NOT_FOUND", "Paid online order not found."));
        return toResponse(order);
    }

    @Transactional
    public SettlementOrderResponse settle(Long orderId, String payoutReference) {
        String reference = payoutReference == null ? "" : payoutReference.trim();
        if (reference.isEmpty()) {
            throw new BadRequestException("PAYOUT_REFERENCE_REQUIRED", "Enter the UTR or transaction reference.");
        }
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("ORDER_NOT_FOUND", "Order not found."));
        if (!"RAZORPAY".equals(order.getPaymentMethod()) || order.getPaymentStatus() != PaymentStatus.PAID
                || order.getPayoutStatus() != PayoutStatus.PENDING_SETTLEMENT) {
            throw new ConflictException("SETTLEMENT_NOT_PENDING", "This order is not awaiting settlement.");
        }
        order.setPayoutStatus(PayoutStatus.SETTLED);
        order.setPayoutReference(reference);
        order.setSettledAt(Instant.now());
        return toResponse(orderRepository.save(order));
    }

    private static BigDecimal sumByStatus(List<Order> orders, PayoutStatus status) {
        return orders.stream()
                .filter(order -> order.getPayoutStatus() == status)
                .map(Order::getSubtotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    private static SettlementOrderResponse toResponse(Order order) {
        return new SettlementOrderResponse(
                order.getId(),
                order.getOrderNumber(),
                order.getTotalAmount(),
                order.getSubtotal(),
                order.getFarmer().getId(),
                order.getFarmer().getName(),
                order.getFarmer().getPhone(),
                order.getFarmer().getPayoutUpiId(),
                order.getFarmer().getPayoutAccountName(),
                order.getFarmer().getPayoutBankName(),
                order.getFarmer().getPayoutAccountNumber(),
                order.getFarmer().getPayoutIfscCode(),
                order.getPayoutStatus(),
                order.getPayoutReference(),
                order.getPayoutReminderAt(),
                order.getSettledAt());
    }
}
