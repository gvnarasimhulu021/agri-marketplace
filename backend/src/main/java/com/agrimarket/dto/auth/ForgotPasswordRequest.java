package com.agrimarket.dto.auth;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** Payload for POST /api/auth/forgot-password/request-otp. */
public record ForgotPasswordRequest(

        @NotBlank(message = "email is required")
        @Email(message = "must be a well-formed email address")
        @Size(max = 160, message = "email must be at most 160 characters")
        String email
) {
}
