package com.agrimarket.dto.auth;

import com.agrimarket.enums.Role;

/**
 * Registration data held alongside an unused OTP until the email is verified.
 * The password is already BCrypt-hashed before this record is serialized.
 */
public record PendingRegistration(
        String name,
        String email,
        String passwordHash,
        Role role,
        String phone,
        String farmName,
        String farmAddress,
        String city,
        String state
) {
}
