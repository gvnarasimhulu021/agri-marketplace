package com.agrimarket.dto.admin;

import java.math.BigDecimal;
import java.util.List;

public record SettlementsResponse(
        List<SettlementOrderResponse> orders,
        BigDecimal totalCollectedOnline,
        BigDecimal pendingFarmerPayouts,
        BigDecimal totalSettled
) {
}
