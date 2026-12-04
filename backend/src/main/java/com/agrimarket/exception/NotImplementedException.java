package com.agrimarket.exception;

import org.springframework.http.HttpStatus;

/**
 * A dependency that is intentionally absent in v1 (e.g. product reviews).
 */
public class NotImplementedException extends ApiException {

    public NotImplementedException(String message) {
        super(HttpStatus.NOT_IMPLEMENTED, "NOT_IMPLEMENTED", message);
    }
}
