package com.agrimarket.service;

import com.agrimarket.dto.order.CheckoutRequest;
import com.agrimarket.dto.order.CheckoutResponse;
import com.agrimarket.dto.payment.RazorpayCreateOrderResponse;
import com.agrimarket.dto.payment.RazorpayVerifyRequest;
import com.agrimarket.exception.BadRequestException;
import com.razorpay.Order;
import com.razorpay.RazorpayClient;
import com.razorpay.RazorpayException;
import com.razorpay.Utils;
import org.json.JSONObject;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.Map;

@Service
public class PaymentService {

    private final OrderService orderService;
    private final String keyId;
    private final String keySecret;
    private volatile RazorpayClient razorpayClient;

    public PaymentService(OrderService orderService,
                          @Value("${razorpay.key-id:${RAZORPAY_KEY_ID:rzp_test_U8EdIaQ8oTj8Ec}}") String keyId,
                          @Value("${razorpay.key-secret:${RAZORPAY_KEY_SECRET:}}") String keySecret) {
        this.orderService = orderService;
        this.keyId = keyId;
        this.keySecret = keySecret;
    }

    @Transactional
    public RazorpayCreateOrderResponse createOrder(Long buyerId, CheckoutRequest request) {
        CheckoutResponse checkout = orderService.createOnlineCheckout(buyerId, request);
        BigDecimal total = checkout.orders().stream()
                .map(order -> order.totalAmount())
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        long amountPaise;
        try {
            amountPaise = total.movePointRight(2).longValueExact();
            RazorpayClient client = getRazorpayClient();
            JSONObject payload = new JSONObject()
                    .put("amount", amountPaise)
                    .put("currency", "INR")
                    .put("receipt", checkout.checkoutGroupId());
            Order gatewayOrder = client.orders.create(payload);
            String razorpayOrderId = gatewayOrder.get("id");
            orderService.attachRazorpayOrderId(buyerId, checkout.checkoutGroupId(), razorpayOrderId);
            return new RazorpayCreateOrderResponse(
                    razorpayOrderId, amountPaise, "INR", keyId, checkout.checkoutGroupId());
        } catch (ArithmeticException ex) {
            throw new IllegalStateException("Checkout amount cannot be represented in paise.", ex);
        } catch (RazorpayException ex) {
            throw new IllegalStateException("Razorpay could not create the payment order.", ex);
        }
    }

    @Transactional
    public CheckoutResponse verify(Long buyerId, RazorpayVerifyRequest request) {
        ensureCredentials();
        JSONObject attributes = new JSONObject(Map.of(
                "razorpay_order_id", request.razorpayOrderId(),
                "razorpay_payment_id", request.razorpayPaymentId(),
                "razorpay_signature", request.razorpaySignature()));
        try {
            if (!Utils.verifyPaymentSignature(attributes, keySecret)) {
                throw new BadRequestException("INVALID_PAYMENT_SIGNATURE", "Payment verification failed.");
            }
        } catch (RazorpayException ex) {
            throw new BadRequestException("INVALID_PAYMENT_SIGNATURE", "Payment verification failed.");
        }
        return orderService.completeOnlinePayment(
                buyerId,
                request.checkoutGroupId(),
                request.razorpayOrderId(),
                request.razorpayPaymentId(),
                request.razorpaySignature());
    }

    private void ensureCredentials() {
        if (keyId == null || keyId.isBlank() || keySecret == null || keySecret.isBlank()) {
            throw new IllegalStateException("Razorpay credentials are not configured.");
        }
    }

    private RazorpayClient getRazorpayClient() {
        RazorpayClient client = razorpayClient;
        if (client != null) {
            return client;
        }
        synchronized (this) {
            client = razorpayClient;
            if (client == null) {
                ensureCredentials();
                try {
                    client = new RazorpayClient(keyId, keySecret);
                    razorpayClient = client;
                } catch (RazorpayException ex) {
                    throw new IllegalStateException("Razorpay client could not be initialized.", ex);
                }
            }
        }
        return client;
    }
}
