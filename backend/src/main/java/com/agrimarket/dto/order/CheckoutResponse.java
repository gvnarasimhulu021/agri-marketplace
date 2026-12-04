package com.agrimarket.dto.order;

import java.util.List;

public record CheckoutResponse(
        List<OrderResponse> orders,
        String checkoutGroupId
) {
}
