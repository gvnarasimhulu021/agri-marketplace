package com.agrimarket.mapper;

import com.agrimarket.dto.order.OrderItemResponse;
import com.agrimarket.dto.order.OrderResponse;
import com.agrimarket.dto.order.OrderStatusHistoryResponse;
import com.agrimarket.entity.Order;
import com.agrimarket.entity.OrderItem;
import com.agrimarket.entity.OrderStatusHistory;

import java.util.List;

public final class OrderMapper {

    private OrderMapper() {
    }

    public static OrderResponse toResponse(Order order, List<OrderStatusHistory> history) {
        List<OrderItemResponse> items = order.getItems().stream()
                .map(OrderMapper::toItem)
                .toList();
        List<OrderStatusHistoryResponse> trail = history == null
                ? List.of()
                : history.stream().map(OrderMapper::toHistory).toList();

        return new OrderResponse(
                order.getId(),
                order.getOrderNumber(),
                order.getCheckoutGroupId(),
                order.getStatus(),
                order.getPaymentMethod(),
                order.getPaymentStatus(),
                order.getPayoutStatus(),
                order.getPayoutReference(),
                order.getPayoutReminderAt(),
                order.getBuyer().getId(),
                order.getBuyer().getName(),
                order.getFarmer().getId(),
                order.getFarmer().getName(),
                order.getFarmer().getFarmName(),
                order.getSubtotal(),
                order.getDeliveryFee(),
                order.getTotalAmount(),
                order.getDeliveryAddress(),
                order.getDeliveryPhone(),
                order.getDeliveryNotes(),
                order.getPlacedAt(),
                order.getDeliveredAt(),
                order.getCreatedAt(),
                order.getUpdatedAt(),
                items,
                trail);
    }

    public static OrderItemResponse toItem(OrderItem item) {
        return new OrderItemResponse(
                item.getId(),
                item.getProduct().getId(),
                item.getProductTitle(),
                item.getUnitPrice(),
                item.getUnit(),
                item.getQuantity(),
                item.getLineTotal());
    }

    public static OrderStatusHistoryResponse toHistory(OrderStatusHistory entry) {
        return new OrderStatusHistoryResponse(
                entry.getId(),
                entry.getFromStatus(),
                entry.getToStatus(),
                entry.getChangedBy() == null ? null : entry.getChangedBy().getName(),
                entry.getNote(),
                entry.getCreatedAt());
    }
}
