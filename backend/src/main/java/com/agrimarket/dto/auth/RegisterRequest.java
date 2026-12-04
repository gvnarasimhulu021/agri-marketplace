package com.agrimarket.dto.auth;

import com.agrimarket.enums.Role;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/**
 * Payload for POST /api/auth/register. Admin accounts cannot be created here.
 */
public record RegisterRequest(

        @NotBlank(message = "name is required")
        @Size(min = 3, max = 100, message = "name must be between 3 and 100 characters")
        String name,

        @NotBlank(message = "email is required")
        @Email(message = "must be a well-formed email address")
        @Size(max = 160, message = "email must be at most 160 characters")
        String email,

        @NotBlank(message = "password is required")
        @Size(min = 8, max = 72, message = "password must be between 8 and 72 characters")
        @Pattern(regexp = "^(?=.*[A-Za-z])(?=.*\\d).+$",
                message = "password must contain at least one letter and one digit")
        String password,

        @Pattern(regexp = "^$|^[6-9]\\d{9}$", message = "phone must be a valid 10-digit Indian mobile number")
        String phone,

        @NotNull(message = "role is required")
        Role role,

        @Size(max = 120, message = "farmName must be at most 120 characters")
        String farmName,

        @Size(max = 255, message = "farmAddress must be at most 255 characters")
        String farmAddress,

        @Size(max = 80, message = "city must be at most 80 characters")
        String city,

        @Size(max = 80, message = "state must be at most 80 characters")
        String state
) {
}
