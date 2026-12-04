package com.agrimarket.dto.admin;

import com.agrimarket.enums.AccountStatus;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/**
 * Approve a pending farmer (ACTIVE) or block/unblock an account (BLOCKED).
 * PENDING is rejected: only the registration flow may create pending accounts.
 */
public record UserStatusRequest(

        @NotNull(message = "status is required")
        AccountStatus status,

        @Size(max = 300, message = "reason must be at most 300 characters")
        String reason
) {
}
