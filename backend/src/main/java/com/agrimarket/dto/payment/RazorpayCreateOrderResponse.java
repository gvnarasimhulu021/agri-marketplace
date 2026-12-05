package com.agrimarket.dto.payment;

public record RazorpayCreateOrderResponse(
        String razorpayOrderId,
        int amount,
        String currency,
        String keyId,
        String checkoutGroupId
) {
}
