package com.agrimarket.dto.order;

import java.math.BigDecimal;

public record FarmerDashboardResponse(
        long activeProducts,
        long totalProducts,
        long totalOrders,
        long pendingOrders,
        long deliveredOrders,
        BigDecimal revenueDelivered,
        long unsettledOnlinePaymentCount,
        BigDecimal unsettledOnlinePaymentAmount
) {
}
