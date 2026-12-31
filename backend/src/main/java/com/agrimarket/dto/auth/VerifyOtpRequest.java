package com.agrimarket.dto.auth;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/**
 * Payload for POST /api/auth/verify-otp. The normal flow sends only
 * {@code { email, otp }} and uses the pending registration stored with the OTP.
 * Callers may also pass a full {@code registration} object to override it.
 */
public record VerifyOtpRequest(

        @NotBlank(message = "email is required")
        @Email(message = "must be a well-formed email address")
        @Size(max = 160, message = "email must be at most 160 characters")
        String email,

        @NotBlank(message = "otp is required")
        @Pattern(regexp = "^\\d{6}$", message = "otp must be a 6-digit numeric code")
        String otp,

        @Valid
        RegisterRequest registration
) {
}
