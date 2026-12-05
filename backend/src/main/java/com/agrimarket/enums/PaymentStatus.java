package com.agrimarket.enums;

public enum PaymentStatus {
    /** Payment has not yet been collected or verified. */
    PENDING,
    /** Payment was collected in cash or verified by the payment gateway. */
    PAID
}
