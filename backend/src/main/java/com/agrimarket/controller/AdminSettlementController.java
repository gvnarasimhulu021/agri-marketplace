package com.agrimarket.controller;

import com.agrimarket.dto.admin.SettleOrderRequest;
import com.agrimarket.dto.admin.SettlementOrderResponse;
import com.agrimarket.dto.admin.SettlementsResponse;
import com.agrimarket.enums.PayoutStatus;
import com.agrimarket.service.SettlementService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/settlements")
public class AdminSettlementController {

    private final SettlementService settlementService;

    public AdminSettlementController(SettlementService settlementService) {
        this.settlementService = settlementService;
    }

    @GetMapping
    public SettlementsResponse list(@RequestParam(required = false) PayoutStatus status) {
        return settlementService.list(status);
    }

    @GetMapping("/{orderId}")
    public SettlementOrderResponse get(@PathVariable Long orderId) {
        return settlementService.get(orderId);
    }

    @PostMapping("/{orderId}/settle")
    public SettlementOrderResponse settle(@PathVariable Long orderId,
                                          @Valid @RequestBody SettleOrderRequest request) {
        return settlementService.settle(orderId, request.payoutReference());
    }
}
