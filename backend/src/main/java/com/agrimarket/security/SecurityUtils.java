package com.agrimarket.security;

import com.agrimarket.exception.ForbiddenOperationException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

/**
 * Convenience accessors for the current principal inside services.
 */
public final class SecurityUtils {

    private SecurityUtils() {
    }

    public static UserPrincipal currentUser() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !(authentication.getPrincipal() instanceof UserPrincipal principal)) {
            throw new ForbiddenOperationException("UNAUTHENTICATED", "No authenticated user in context.");
        }
        return principal;
    }

    public static Long currentUserId() {
        return currentUser().id();
    }
}
