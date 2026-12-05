package com.agrimarket.dto.payment;

public record RazorpayCreateOrderResponse(
        String razorpayOrderId,
        long amount,
        String currency,
        String keyId,
        String checkoutGroupId
) {
}
