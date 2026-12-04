package com.agrimarket.controller;

import com.agrimarket.dto.common.PageResponse;
import com.agrimarket.dto.order.OrderResponse;
import com.agrimarket.dto.order.OrderStatusUpdateRequest;
import com.agrimarket.enums.OrderStatus;
import com.agrimarket.security.SecurityUtils;
import com.agrimarket.service.OrderService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;

@RestController
@RequestMapping("/api/admin/orders")
@Tag(name = "Admin orders")
@Validated
public class AdminOrderController {

    private final OrderService orderService;

    public AdminOrderController(OrderService orderService) {
        this.orderService = orderService;
    }

    @Operation(summary = "List every order with monitoring filters")
    @GetMapping
    public PageResponse<OrderResponse> list(
            @RequestParam(required = false) OrderStatus status,
            @RequestParam(required = false) Long farmerId,
            @RequestParam(required = false) Long buyerId,
            @RequestParam(required = false) String q,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) Instant from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) Instant to,
            @RequestParam(defaultValue = "0") @Min(0) int page,
            @RequestParam(defaultValue = "12") @Min(1) @Max(60) int size) {
        return orderService.adminOrders(status, farmerId, buyerId, q, from, to, page, size);
    }

    @Operation(summary = "Order detail with history")
    @GetMapping("/{id}")
    public OrderResponse get(@PathVariable Long id) {
        return orderService.adminOrder(id);
    }

    @Operation(summary = "Override an order status")
    @PatchMapping("/{id}/status")
    public OrderResponse updateStatus(@PathVariable Long id,
                                      @Valid @RequestBody OrderStatusUpdateRequest request) {
        return orderService.adminUpdateStatus(SecurityUtils.currentUserId(), id, request);
    }
}
