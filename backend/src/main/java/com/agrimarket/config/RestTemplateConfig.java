package com.agrimarket.config;

import org.springframework.boot.web.client.RestTemplateBuilder;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.client.RestTemplate;

import java.time.Duration;

/**
 * HTTP client used for outbound HTTPS calls such as the Brevo email API.
 * No SMTP / JavaMailSender is used (Render's free tier blocks outbound SMTP).
 */
@Configuration
public class RestTemplateConfig {

    @Bean
    public RestTemplate brevoRestTemplate(RestTemplateBuilder builder) {
        return builder
                .setConnectTimeout(Duration.ofSeconds(5))
                .setReadTimeout(Duration.ofSeconds(10))
                .build();
    }
}
