package com.agrimarket.service;

import com.agrimarket.dto.auth.OtpSentResponse;
import com.agrimarket.dto.auth.PendingRegistration;
import com.agrimarket.dto.auth.RegisterRequest;
import com.agrimarket.dto.auth.VerifyOtpRequest;
import com.agrimarket.entity.EmailOtp;
import com.agrimarket.enums.Role;
import com.agrimarket.exception.BadRequestException;
import com.agrimarket.exception.ConflictException;
import com.agrimarket.exception.EmailDeliveryException;
import com.agrimarket.repository.EmailOtpRepository;
import com.agrimarket.repository.UserRepository;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.web.util.HtmlUtils;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.HexFormat;
import java.util.List;
import java.util.Locale;
import java.util.Map;

/**
 * Sign-up email OTP verification delivered through Brevo's HTTPS REST API.
 * Uses RestTemplate only - never SMTP / JavaMailSender.
 */
@Service
public class OtpService {

    private static final Logger log = LoggerFactory.getLogger(OtpService.class);
    private static final String BREVO_EMAIL_URL = "https://api.brevo.com/v3/smtp/email";
    static final int OTP_EXPIRY_MINUTES = 10;
    static final int RESEND_AFTER_SECONDS = 45;
    static final int MAX_ATTEMPTS = 5;
    private static final int MAX_PROVIDER_BODY_CHARS = 1000;
    private static final SecureRandom RANDOM = new SecureRandom();

    private final EmailOtpRepository otpRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final ObjectMapper objectMapper;
    private final BrevoEmailClient brevoEmailClient;
    private final AuthService authService;
    private final TransactionTemplate transactionTemplate;

    @Value("${BREVO_API_KEY:}")
    private String brevoApiKey;

    @Value("${MAIL_FROM:}")
    private String mailFrom;

    public OtpService(EmailOtpRepository otpRepository,
                      UserRepository userRepository,
                      PasswordEncoder passwordEncoder,
                      ObjectMapper objectMapper,
                      BrevoEmailClient brevoEmailClient,
                      AuthService authService,
                      PlatformTransactionManager transactionManager) {
        this.otpRepository = otpRepository;
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.objectMapper = objectMapper;
        this.brevoEmailClient = brevoEmailClient;
        this.authService = authService;
        this.transactionTemplate = new TransactionTemplate(transactionManager);
    }

    /**
     * Validates the registration payload, checks email availability, sends a
     * 6-digit OTP via Brevo, and stores its hash plus pending registration data.
     */
    public OtpSentResponse requestOtp(RegisterRequest request) {
        if (request.role() == Role.ADMIN) {
            throw new BadRequestException("ROLE_NOT_ALLOWED",
                    "Admin accounts cannot be self-registered.");
        }

        String email = normalizeEmail(request.email());
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw new ConflictException("EMAIL_IN_USE",
                    "An account with this email already exists.");
        }

        String otp = generateOtp();
        PendingRegistration pending = new PendingRegistration(
                request.name().trim(),
                email,
                passwordEncoder.encode(request.password()),
                request.role(),
                blankToNull(request.phone()),
                blankToNull(request.farmName()),
                blankToNull(request.farmAddress()),
                blankToNull(request.city()),
                blankToNull(request.state())
        );

        // Send first so a Brevo failure never leaves an undeliverable active code.
        sendOtpEmail(email, pending.name(),
                "Your AgriMarket verification code", buildSignupHtmlEmail(pending.name(), otp));

        EmailOtp entity = new EmailOtp(
                email,
                hashOtp(email, otp),
                Instant.now().plusSeconds(OTP_EXPIRY_MINUTES * 60L),
                serializePending(pending),
                EmailOtp.PURPOSE_SIGNUP
        );
        // Overwrite any previous unused sign-up OTP for this email atomically.
        transactionTemplate.executeWithoutResult(status -> {
            otpRepository.deleteByEmailAndPurpose(email, EmailOtp.PURPOSE_SIGNUP);
            otpRepository.save(entity);
        });

        return new OtpSentResponse(email, OTP_EXPIRY_MINUTES * 60, RESEND_AFTER_SECONDS);
    }

    /**
     * Verifies the OTP (expiry, code, attempt limit), marks it verified and
     * creates the user using the chosen role and existing approval rules.
     */
    @Transactional
    public com.agrimarket.dto.auth.AuthResponse verifyOtp(VerifyOtpRequest request) {
        String email = normalizeEmail(request.email());
        EmailOtp otp = otpRepository.findByEmailAndPurpose(email, EmailOtp.PURPOSE_SIGNUP)
                .orElseThrow(() -> new BadRequestException("OTP_NOT_FOUND",
                        "No verification code found for this email. Please request a new one."));

        if (otp.isVerified()) {
            throw new BadRequestException("OTP_ALREADY_USED",
                    "This verification code has already been used. Please sign in or request a new one.");
        }
        if (otp.getAttempts() >= MAX_ATTEMPTS) {
            otpRepository.delete(otp);
            throw new BadRequestException("OTP_MAX_ATTEMPTS",
                    "Too many incorrect attempts. Please request a new verification code.");
        }
        if (otp.getExpiresAt().isBefore(Instant.now())) {
            otpRepository.delete(otp);
            throw new BadRequestException("OTP_EXPIRED",
                    "This verification code has expired. Please request a new one.");
        }

        String expectedHash = hashOtp(email, request.otp());
        if (!MessageDigest.isEqual(
                otp.getOtpCode().getBytes(StandardCharsets.UTF_8),
                expectedHash.getBytes(StandardCharsets.UTF_8))) {
            int attempts = otp.getAttempts() + 1;
            otp.setAttempts(attempts);
            if (attempts >= MAX_ATTEMPTS) {
                otpRepository.delete(otp);
                throw new BadRequestException("OTP_MAX_ATTEMPTS",
                        "Too many incorrect attempts. Please request a new verification code.");
            }
            otpRepository.save(otp);
            throw new BadRequestException("INVALID_OTP",
                    "Incorrect verification code. " + (MAX_ATTEMPTS - attempts) + " attempts remaining.");
        }

        PendingRegistration pending = resolvePendingRegistration(request, otp);
        otp.setVerified(true);
        otpRepository.save(otp);

        return authService.registerVerified(pending);
    }

    private PendingRegistration resolvePendingRegistration(VerifyOtpRequest request, EmailOtp otp) {
        RegisterRequest override = request.registration();
        if (override == null) {
            try {
                return objectMapper.readValue(otp.getRegistrationData(), PendingRegistration.class);
            } catch (JsonProcessingException ex) {
                log.error("Corrupt pending registration data for {}", otp.getEmail(), ex);
                throw new BadRequestException("OTP_NOT_FOUND",
                        "Pending registration data is unavailable. Please request a new verification code.");
            }
        }

        if (override.role() == Role.ADMIN) {
            throw new BadRequestException("ROLE_NOT_ALLOWED",
                    "Admin accounts cannot be self-registered.");
        }
        if (!normalizeEmail(override.email()).equals(otp.getEmail())) {
            throw new BadRequestException("EMAIL_MISMATCH",
                    "The registration email must match the email that received the code.");
        }
        return new PendingRegistration(
                override.name().trim(),
                otp.getEmail(),
                passwordEncoder.encode(override.password()),
                override.role(),
                blankToNull(override.phone()),
                blankToNull(override.farmName()),
                blankToNull(override.farmAddress()),
                blankToNull(override.city()),
                blankToNull(override.state())
        );
    }

    /**
     * Shared Brevo HTTPS sender used by sign-up OTPs and password reset OTPs.
     * Never uses SMTP / JavaMailSender.
     */
    public void sendOtpEmail(String email, String name, String subject, String htmlContent) {
        if (brevoApiKey == null || brevoApiKey.isBlank()) {
            log.error("BREVO_API_KEY is missing; cannot send email to {}", email);
            throw new EmailDeliveryException(HttpStatus.SERVICE_UNAVAILABLE,
                    "EMAIL_DELIVERY_FAILED",
                    "Email service is not configured: BREVO_API_KEY is missing on the server.",
                    null, null);
        }
        if (mailFrom == null || mailFrom.isBlank()) {
            log.error("MAIL_FROM is missing; cannot send email to {}", email);
            throw new EmailDeliveryException(HttpStatus.SERVICE_UNAVAILABLE,
                    "EMAIL_DELIVERY_FAILED",
                    "Email service is not configured: MAIL_FROM is missing on the server.",
                    null, null);
        }

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        headers.setAccept(List.of(MediaType.APPLICATION_JSON));
        headers.set("api-key", brevoApiKey.trim());

        Map<String, Object> payload = Map.of(
                "sender", Map.of("name", "AgriMarket", "email", mailFrom.trim()),
                "to", List.of(Map.of("email", email, "name", name)),
                "subject", subject,
                "htmlContent", htmlContent
        );

        try {
            ResponseEntity<String> response = brevoEmailClient.post(
                    BREVO_EMAIL_URL, headers, payload);
            if (response.getStatusCode().is2xxSuccessful()) {
                log.info("OTP email delivered via Brevo to {}", email);
                return;
            }
            String body = truncate(response.getBody());
            log.error("Brevo returned HTTP {} for OTP email to {}: {}",
                    response.getStatusCode().value(), email, body);
            throw new EmailDeliveryException(HttpStatus.BAD_GATEWAY,
                    "EMAIL_DELIVERY_FAILED",
                    "Email delivery failed: Brevo API returned HTTP "
                            + response.getStatusCode().value()
                            + (body.isEmpty() ? "" : ": " + body),
                    response.getStatusCode().value(), body);
        } catch (RestClientResponseException ex) {
            String body = truncate(ex.getResponseBodyAsString());
            int status = ex.getRawStatusCode();
            log.error("Brevo OTP delivery failed with HTTP {} for {}: {}", status, email, body);
            throw new EmailDeliveryException(HttpStatus.BAD_GATEWAY,
                    "EMAIL_DELIVERY_FAILED",
                    "Email delivery failed: Brevo API returned HTTP " + status
                            + (body.isEmpty() ? "" : ": " + body),
                    status, body);
        } catch (ResourceAccessException ex) {
            log.error("Brevo OTP delivery could not connect for {}", email, ex);
            throw new EmailDeliveryException(HttpStatus.BAD_GATEWAY,
                    "EMAIL_DELIVERY_FAILED",
                    "Email delivery failed: could not reach Brevo API (" + ex.getMessage() + ")",
                    null, null);
        }
    }

    private static String buildSignupHtmlEmail(String name, String otp) {
        String safeName = HtmlUtils.htmlEscape(name);
        return """
                <!doctype html>
                <html lang="en">
                  <body style="margin:0;padding:24px;background:#f4f6f1;font-family:Arial,Helvetica,sans-serif;color:#17241e;">
                    <div style="max-width:480px;margin:0 auto;background:#ffffff;border:1px solid #e2e8e5;border-radius:16px;padding:32px;">
                      <p style="margin:0 0 8px;font-size:12px;font-weight:bold;letter-spacing:2px;color:#b45309;text-transform:uppercase;">AgriMarket</p>
                      <h1 style="margin:0 0 16px;font-size:22px;color:#041a12;">Verify your email</h1>
                      <p style="margin:0 0 20px;font-size:14px;line-height:1.6;color:#475569;">Hi %s, use the code below to finish creating your AgriMarket account.</p>
                      <div style="margin:0 0 20px;padding:20px;text-align:center;background:#ecfdf5;border:1px dashed #10b981;border-radius:12px;">
                        <span style="font-size:32px;font-weight:bold;letter-spacing:8px;color:#065f46;">%s</span>
                      </div>
                      <p style="margin:0 0 8px;font-size:13px;color:#475569;">This code expires in <strong>10 minutes</strong>.</p>
                      <p style="margin:0;font-size:12px;color:#94a3b8;">If you did not request this code, you can safely ignore this email.</p>
                    </div>
                  </body>
                </html>
                """.formatted(safeName, otp);
    }

    static String generateOtp() {
        return String.format(Locale.ROOT, "%06d", RANDOM.nextInt(1_000_000));
    }

    static String hashOtp(String email, String otp) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hashed = digest.digest((email + ":" + otp).getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(hashed);
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException("SHA-256 is unavailable", ex);
        }
    }

    private String serializePending(PendingRegistration pending) {
        try {
            return objectMapper.writeValueAsString(pending);
        } catch (JsonProcessingException ex) {
            throw new IllegalStateException("Could not serialize pending registration", ex);
        }
    }

    private static String normalizeEmail(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }

    private static String blankToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private static String truncate(String value) {
        if (value == null || value.isBlank()) {
            return "";
        }
        return value.length() <= MAX_PROVIDER_BODY_CHARS
                ? value
                : value.substring(0, MAX_PROVIDER_BODY_CHARS) + "...";
    }
}
