package com.agrimarket.dto.farmer;

import jakarta.validation.constraints.Size;

public record PayoutDetailsRequest(
        @Size(max = 120) String payoutAccountName,
        @Size(max = 120) String payoutUpiId,
        @Size(max = 120) String payoutBankName,
        @Size(max = 40) String payoutAccountNumber,
        @Size(max = 20) String payoutIfscCode
) {
}
