package com.agrimarket.exception;

import org.springframework.http.HttpStatus;

/**
 * Base class for expected, client-facing errors. Each instance carries the HTTP
 * status to return and a stable machine-readable {@code code} for the frontend.
 */
public abstract class ApiException extends RuntimeException {

    private final HttpStatus status;
    private final String code;

    protected ApiException(HttpStatus status, String code, String message) {
        super(message);
        this.status = status;
        this.code = code;
    }

    public HttpStatus getStatus() {
        return status;
    }

    public String getCode() {
        return code;
    }
}
