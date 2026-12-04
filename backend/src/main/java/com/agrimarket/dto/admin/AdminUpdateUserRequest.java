package com.agrimarket.dto.admin;

import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/**
 * Partial profile update. A null field is left untouched; an empty string
 * clears an optional field such as phone or farmName.
 */
public record AdminUpdateUserRequest(

        @Size(min = 3, max = 100, message = "name must be between 3 and 100 characters")
        String name,

        @Pattern(regexp = "^$|^[6-9]\\d{9}$", message = "phone must be a valid 10-digit Indian mobile number")
        String phone,

        @Size(max = 120, message = "farmName must be at most 120 characters")
        String farmName,

        @Size(max = 80, message = "city must be at most 80 characters")
        String city
) {
}
