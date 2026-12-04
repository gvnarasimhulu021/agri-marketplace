package com.agrimarket.dto.auth;

import com.agrimarket.enums.AccountStatus;
import com.agrimarket.enums.Role;

/**
 * Safe projection of a user. Never contains the password hash.
 */
public record UserSummary(
        Long id,
        String name,
        String email,
        String phone,
        Role role,
        AccountStatus status,
        String farmName,
        String city,
        String state
) {
}
