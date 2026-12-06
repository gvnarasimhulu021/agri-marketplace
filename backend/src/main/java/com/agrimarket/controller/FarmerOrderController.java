package com.agrimarket.controller;

import com.agrimarket.dto.common.PageResponse;
import com.agrimarket.dto.farmer.PayoutDetailsRequest;
import com.agrimarket.dto.farmer.PayoutDetailsResponse;
import com.agrimarket.dto.order.FarmerDashboardResponse;
import com.agrimarket.dto.order.OrderResponse;
import com.agrimarket.dto.order.OrderStatusUpdateRequest;
import com.agrimarket.enums.OrderStatus;
import com.agrimarket.security.SecurityUtils;
import com.agrimarket.service.OrderService;
import com.agrimarket.service.PayoutDetailsService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;

@RestController
@RequestMapping("/api/farmer")
@Tag(name = "Farmer orders")
@Validated
public class FarmerOrderController {

    private final OrderService orderService;
    private final PayoutDetailsService payoutDetailsService;

    public FarmerOrderController(OrderService orderService, PayoutDetailsService payoutDetailsService) {
        this.orderService = orderService;
        this.payoutDetailsService = payoutDetailsService;
    }

    @Operation(summary = "Farmer KPI counters")
    @GetMapping("/dashboard")
    public FarmerDashboardResponse dashboard() {
        return orderService.farmerDashboard(SecurityUtils.currentUserId());
    }

    @Operation(summary = "View payout details for the authenticated farmer")
    @GetMapping("/payout-details")
    public PayoutDetailsResponse payoutDetails() {
        return payoutDetailsService.get(SecurityUtils.currentUserId());
    }

    @Operation(summary = "Save payout details for the authenticated farmer")
    @PutMapping("/payout-details")
    public PayoutDetailsResponse updatePayoutDetails(@Valid @RequestBody PayoutDetailsRequest request) {
        return payoutDetailsService.update(SecurityUtils.currentUserId(), request);
    }

    @Operation(summary = "List orders for the authenticated farmer")
    @GetMapping("/orders")
    public PageResponse<OrderResponse> list(
            @RequestParam(required = false) OrderStatus status,
            @RequestParam(required = false) String q,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) Instant from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) Instant to,
            @RequestParam(defaultValue = "0") @Min(0) int page,
            @RequestParam(defaultValue = "12") @Min(1) @Max(60) int size) {
        return orderService.farmerOrders(SecurityUtils.currentUserId(), status, q, from, to, page, size);
    }

    @Operation(summary = "Farmer order detail with history")
    @GetMapping("/orders/{id}")
    public OrderResponse get(@PathVariable Long id) {
        return orderService.farmerOrder(SecurityUtils.currentUserId(), id);
    }

    @Operation(summary = "Advance or cancel one of the farmer's orders")
    @PatchMapping("/orders/{id}/status")
    public OrderResponse updateStatus(@PathVariable Long id,
                                      @Valid @RequestBody OrderStatusUpdateRequest request) {
        return orderService.farmerUpdateStatus(SecurityUtils.currentUserId(), id, request);
    }

    @Operation(summary = "Remind admin about a pending online farmer payout")
    @PostMapping("/orders/{id}/payout-reminder")
    public OrderResponse remindAdminOfPayout(@PathVariable Long id) {
        return orderService.remindAdminOfPayout(SecurityUtils.currentUserId(), id);
    }
}
