package com.agrimarket.dto.admin;

import com.agrimarket.enums.AccountStatus;
import com.agrimarket.enums.Role;

import java.time.Instant;

/**
 * Admin view of a user. {@code productCount} and {@code orderCount} are only
 * populated on the detail endpoint so the list stays a single query.
 */
public record AdminUserResponse(
        Long id,
        String name,
        String email,
        String phone,
        Role role,
        AccountStatus status,
        String farmName,
        String farmAddress,
        String city,
        String state,
        Instant createdAt,
        Long productCount,
        Long orderCount
) {
}
