package com.agrimarket.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

import java.time.Instant;

/**
 * A single pending (or recently verified) email verification code for sign up.
 * {@code otpCode} stores a SHA-256 hash of {@code email + ":" + code}, never the
 * plain 6-digit code. {@code registrationData} holds the pending registration
 * JSON (with the password already BCrypt-hashed) so verification only needs
 * {@code { email, otp }}.
 */
@Entity
@Table(
        name = "email_otps",
        uniqueConstraints = @UniqueConstraint(name = "uk_email_otps_email_purpose", columnNames = {"email", "purpose"})
)
public class EmailOtp {

    public static final String PURPOSE_SIGNUP = "SIGNUP";
    public static final String PURPOSE_PASSWORD_RESET = "PASSWORD_RESET";

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** Always stored lower-cased and trimmed. */
    @Column(nullable = false, length = 160)
    private String email;

    @Column(name = "otp_code", nullable = false, length = 64)
    private String otpCode;

    @Column(name = "expires_at", nullable = false)
    private Instant expiresAt;

    @Column(nullable = false)
    private boolean verified;

    @Column(nullable = false)
    private int attempts;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "purpose", nullable = false, length = 20)
    private String purpose = PURPOSE_SIGNUP;

    @Column(name = "registration_data", length = 2000)
    private String registrationData;

    public EmailOtp() {
        // required by JPA
    }

    public EmailOtp(String email,
                    String otpCode,
                    Instant expiresAt,
                    String registrationData,
                    String purpose) {
        this.email = email;
        this.otpCode = otpCode;
        this.expiresAt = expiresAt;
        this.registrationData = registrationData;
        this.purpose = purpose;
        this.verified = false;
        this.attempts = 0;
        this.createdAt = Instant.now();
    }

    @PrePersist
    void ensureCreatedAt() {
        if (createdAt == null) {
            createdAt = Instant.now();
        }
    }

    public Long getId() {
        return id;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getOtpCode() {
        return otpCode;
    }

    public void setOtpCode(String otpCode) {
        this.otpCode = otpCode;
    }

    public Instant getExpiresAt() {
        return expiresAt;
    }

    public void setExpiresAt(Instant expiresAt) {
        this.expiresAt = expiresAt;
    }

    public boolean isVerified() {
        return verified;
    }

    public void setVerified(boolean verified) {
        this.verified = verified;
    }

    public int getAttempts() {
        return attempts;
    }

    public void setAttempts(int attempts) {
        this.attempts = attempts;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(Instant createdAt) {
        this.createdAt = createdAt;
    }

    public String getPurpose() {
        return purpose;
    }

    public void setPurpose(String purpose) {
        this.purpose = purpose;
    }

    public String getRegistrationData() {
        return registrationData;
    }

    public void setRegistrationData(String registrationData) {
        this.registrationData = registrationData;
    }
}
