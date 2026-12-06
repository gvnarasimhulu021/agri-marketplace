package com.agrimarket.dto.order;

import com.agrimarket.enums.PaymentStatus;
import com.agrimarket.enums.PayoutStatus;

import java.time.Instant;

public record OrderResponse(
        Long id,
        String orderNumber,
        String checkoutGroupId,
        com.agrimarket.enums.OrderStatus status,
        String paymentMethod,
        PaymentStatus paymentStatus,
        PayoutStatus payoutStatus,
        String payoutReference,
        Instant payoutReminderAt,
        Long buyerId,
        String buyerName,
        Long farmerId,
        String farmerName,
        String farmName,
        java.math.BigDecimal subtotal,
        java.math.BigDecimal deliveryFee,
        java.math.BigDecimal totalAmount,
        String deliveryAddress,
        String deliveryPhone,
        String deliveryNotes,
        Instant placedAt,
        Instant deliveredAt,
        Instant createdAt,
        Instant updatedAt,
        java.util.List<OrderItemResponse> items,
        java.util.List<OrderStatusHistoryResponse> history
) {
}
