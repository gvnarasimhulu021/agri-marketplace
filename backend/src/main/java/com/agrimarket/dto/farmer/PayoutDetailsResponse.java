package com.agrimarket.dto.farmer;

public record PayoutDetailsResponse(
        String payoutAccountName,
        String payoutUpiId,
        String payoutBankName,
        String payoutAccountNumber,
        String payoutIfscCode
) {
}
