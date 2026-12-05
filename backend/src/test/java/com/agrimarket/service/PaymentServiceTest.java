package com.agrimarket.service;

import com.agrimarket.exception.GlobalExceptionHandler;
import com.agrimarket.exception.PaymentGatewayException;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;

import java.math.BigDecimal;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class PaymentServiceTest {

    @Test
    void convertsCheckoutAmountToPaiseWithHalfUpRounding() {
        assertEquals(17_000, PaymentService.toPaise(new BigDecimal("170.00")));
        assertEquals(101, PaymentService.toPaise(new BigDecimal("1.005")));
    }

    @Test
    void createsRazorpayReceiptWithinFortyCharacters() {
        String receipt = PaymentService.newReceipt();

        assertTrue(receipt.startsWith("rcpt_"));
        assertTrue(receipt.length() <= 40);
    }

    @Test
    void paymentGatewayFailureReturnsClearJsonMessage() {
        String message = "Online payment could not be started. Try again.";
        var response = new GlobalExceptionHandler()
                .handlePaymentGateway(new PaymentGatewayException(message));

        assertEquals(HttpStatus.BAD_GATEWAY, response.getStatusCode());
        assertEquals(message, response.getBody().get("message"));
    }
}
