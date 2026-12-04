package com.agrimarket.dto.order;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record CheckoutRequest(

        @NotBlank(message = "deliveryAddress is required")
        @Size(min = 10, max = 500, message = "deliveryAddress must be between 10 and 500 characters")
        String deliveryAddress,

        @NotBlank(message = "deliveryPhone is required")
        @Pattern(regexp = "^[6-9]\\d{9}$", message = "deliveryPhone must be a valid 10-digit Indian mobile number")
        String deliveryPhone,

        @Size(max = 300, message = "deliveryNotes must be at most 300 characters")
        String deliveryNotes
) {
}
