package com.agrimarket.dto.admin;

import com.agrimarket.enums.PayoutStatus;

import java.math.BigDecimal;
import java.time.Instant;

public record SettlementOrderResponse(
        Long orderId,
        String orderNumber,
        BigDecimal orderTotal,
        BigDecimal payableAmount,
        Long farmerId,
        String farmerName,
        String farmerPhone,
        String payoutUpiId,
        String payoutAccountName,
        String payoutBankName,
        String payoutAccountNumber,
        String payoutIfscCode,
        PayoutStatus payoutStatus,
        String payoutReference,
        Instant payoutReminderAt,
        Instant settledAt
) {
}
