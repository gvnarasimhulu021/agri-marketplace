package com.agrimarket.dto.auth;

/**
 * Returned by register and login. When a farmer requires admin approval the
 * account is PENDING and {@code token} is null: the client must show an
 * "awaiting approval" state instead of logging in.
 */
public record AuthResponse(
        String token,
        String tokenType,
        long expiresIn,
        UserSummary user
) {
}
