package com.agrimarket.service;

import org.springframework.http.HttpEntity;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestTemplate;

import java.util.Map;

@Component
public class RestTemplateBrevoEmailClient implements BrevoEmailClient {

    private final RestTemplate brevoRestTemplate;

    public RestTemplateBrevoEmailClient(RestTemplate brevoRestTemplate) {
        this.brevoRestTemplate = brevoRestTemplate;
    }

    @Override
    public ResponseEntity<String> post(String url,
                                       org.springframework.http.HttpHeaders headers,
                                       Map<String, Object> body) {
        return brevoRestTemplate.postForEntity(url, new HttpEntity<>(body, headers), String.class);
    }
}
