package com.agrimarket.controller;

import com.agrimarket.dto.order.CheckoutRequest;
import com.agrimarket.dto.order.CheckoutResponse;
import com.agrimarket.dto.payment.RazorpayCreateOrderResponse;
import com.agrimarket.dto.payment.RazorpayVerifyRequest;
import com.agrimarket.security.SecurityUtils;
import com.agrimarket.service.PaymentService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/payments/razorpay")
public class PaymentController {

    private final PaymentService paymentService;

    public PaymentController(PaymentService paymentService) {
        this.paymentService = paymentService;
    }

    @PostMapping("/create-order")
    @ResponseStatus(HttpStatus.CREATED)
    public RazorpayCreateOrderResponse createOrder(@Valid @RequestBody CheckoutRequest request) {
        return paymentService.createOrder(SecurityUtils.currentUserId(), request);
    }

    @PostMapping("/verify")
    public CheckoutResponse verify(@Valid @RequestBody RazorpayVerifyRequest request) {
        return paymentService.verify(SecurityUtils.currentUserId(), request);
    }
}
