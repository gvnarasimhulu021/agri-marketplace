package com.agrimarket.controller;

import com.agrimarket.dto.auth.AuthResponse;
import com.agrimarket.dto.auth.LoginRequest;
import com.agrimarket.dto.auth.OtpSentResponse;
import com.agrimarket.dto.auth.RegisterRequest;
import com.agrimarket.dto.auth.UserSummary;
import com.agrimarket.dto.auth.VerifyOtpRequest;
import com.agrimarket.security.UserPrincipal;
import com.agrimarket.service.AuthService;
import com.agrimarket.service.OtpService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
@Tag(name = "Authentication")
public class AuthController {

    private final AuthService authService;
    private final OtpService otpService;

    public AuthController(AuthService authService, OtpService otpService) {
        this.authService = authService;
        this.otpService = otpService;
    }

    @Operation(summary = "Register a buyer or farmer account")
    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public AuthResponse register(@Valid @RequestBody RegisterRequest request) {
        return authService.register(request);
    }

    @Operation(summary = "Send a 6-digit email verification OTP via Brevo (step 1 of sign up)")
    @PostMapping("/request-otp")
    public OtpSentResponse requestOtp(@Valid @RequestBody RegisterRequest request) {
        return otpService.requestOtp(request);
    }

    @Operation(summary = "Verify the email OTP and create the user (step 2 of sign up)")
    @PostMapping("/verify-otp")
    public AuthResponse verifyOtp(@Valid @RequestBody VerifyOtpRequest request) {
        return otpService.verifyOtp(request);
    }

    @Operation(summary = "Log in and receive a Bearer token")
    @PostMapping("/login")
    public AuthResponse login(@Valid @RequestBody LoginRequest request) {
        return authService.login(request);
    }

    @Operation(summary = "Current authenticated user")
    @GetMapping("/me")
    public UserSummary me(@AuthenticationPrincipal UserPrincipal principal) {
        return authService.me(principal);
    }
}
