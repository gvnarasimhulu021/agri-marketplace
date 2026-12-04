package com.agrimarket.exception;

import org.springframework.http.HttpStatus;

/**
 * Raised when an uploaded file cannot be validated or written to disk.
 */
public class StorageException extends ApiException {

    public StorageException(String code, String message) {
        super(HttpStatus.BAD_REQUEST, code, message);
    }

    public StorageException(String message) {
        this("FILE_STORAGE_FAILED", message);
    }
}
