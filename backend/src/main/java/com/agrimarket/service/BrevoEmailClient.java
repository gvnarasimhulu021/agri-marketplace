package com.agrimarket.service;

import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseEntity;

import java.util.Map;

/**
 * Thin abstraction over the outbound HTTPS call to Brevo's REST API.
 * Implemented with Spring {@code RestTemplate}; no SMTP is involved.
 */
public interface BrevoEmailClient {

    ResponseEntity<String> post(String url, HttpHeaders headers, Map<String, Object> body);
}
