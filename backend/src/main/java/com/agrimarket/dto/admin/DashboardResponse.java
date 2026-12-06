package com.agrimarket.dto.admin;

import com.agrimarket.dto.auth.UserSummary;
import com.agrimarket.dto.order.OrderResponse;
import com.agrimarket.enums.OrderStatus;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

public record DashboardResponse(
        long totalUsers,
        long totalFarmers,
        long totalBuyers,
        long totalAdmins,
        long totalProducts,
        long activeProducts,
        long blockedProducts,
        long outOfStockProducts,
        long totalOrders,
        long codOrders,
        long onlineOrders,
        BigDecimal pendingFarmerPayouts,
        Map<OrderStatus, Long> ordersByStatus,
        BigDecimal revenueDelivered,
        List<OrderResponse> recentOrders,
        List<UserSummary> recentUsers
) {
}
