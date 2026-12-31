package com.agrimarket.exception;

import org.springframework.http.HttpStatus;

/**
 * Raised when the Brevo HTTPS email API cannot deliver an OTP. Carries the
 * upstream HTTP status and response body so the client sees the real error
 * instead of a silent failure.
 */
public class EmailDeliveryException extends ApiException {

    private final Integer providerStatus;
    private final String providerBody;

    public EmailDeliveryException(HttpStatus status,
                                  String code,
                                  String message,
                                  Integer providerStatus,
                                  String providerBody) {
        super(status, code, message);
        this.providerStatus = providerStatus;
        this.providerBody = providerBody;
    }

    public Integer getProviderStatus() {
        return providerStatus;
    }

    public String getProviderBody() {
        return providerBody;
    }
}
