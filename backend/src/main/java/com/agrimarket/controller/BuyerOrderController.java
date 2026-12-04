package com.agrimarket.controller;

import com.agrimarket.dto.common.PageResponse;
import com.agrimarket.dto.order.CancelOrderRequest;
import com.agrimarket.dto.order.CheckoutRequest;
import com.agrimarket.dto.order.CheckoutResponse;
import com.agrimarket.dto.order.OrderResponse;
import com.agrimarket.enums.OrderStatus;
import com.agrimarket.security.SecurityUtils;
import com.agrimarket.service.OrderService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/orders")
@Tag(name = "Buyer orders")
@Validated
public class BuyerOrderController {

    private final OrderService orderService;

    public BuyerOrderController(OrderService orderService) {
        this.orderService = orderService;
    }

    @Operation(summary = "Place an order (cash on delivery or pay online); one order per farmer")
    @PostMapping("/checkout")
    public ResponseEntity<CheckoutResponse> checkout(@Valid @RequestBody CheckoutRequest request) {
        CheckoutResponse response = orderService.checkout(SecurityUtils.currentUserId(), request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @Operation(summary = "List the buyer's orders")
    @GetMapping
    public PageResponse<OrderResponse> list(
            @RequestParam(required = false) OrderStatus status,
            @RequestParam(required = false) String q,
            @RequestParam(defaultValue = "0") @Min(0) int page,
            @RequestParam(defaultValue = "12") @Min(1) @Max(60) int size) {
        return orderService.buyerOrders(SecurityUtils.currentUserId(), status, q, page, size);
    }

    @Operation(summary = "Order detail with status history")
    @GetMapping("/{id}")
    public OrderResponse get(@PathVariable Long id) {
        return orderService.buyerOrder(SecurityUtils.currentUserId(), id);
    }

    @Operation(summary = "Cancel a PENDING order")
    @PatchMapping("/{id}/cancel")
    public OrderResponse cancel(@PathVariable Long id,
                                @Valid @RequestBody(required = false) CancelOrderRequest request) {
        return orderService.cancelByBuyer(SecurityUtils.currentUserId(), id, request);
    }
}
