package com.agrimarket.dto.auth;

/** Response for POST /api/auth/request-otp. Never exposes the OTP code. */
public record OtpSentResponse(
        String email,
        int expiresInSeconds,
        int resendAfterSeconds
) {
}
