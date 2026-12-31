package com.agrimarket.service;

import com.agrimarket.dto.auth.ForgotPasswordRequest;
import com.agrimarket.dto.auth.ForgotPasswordResetRequest;
import com.agrimarket.dto.auth.MessageResponse;
import com.agrimarket.dto.auth.OtpSentResponse;
import com.agrimarket.entity.EmailOtp;
import com.agrimarket.entity.User;
import com.agrimarket.enums.AccountStatus;
import com.agrimarket.exception.BadRequestException;
import com.agrimarket.exception.ForbiddenOperationException;
import com.agrimarket.exception.ResourceNotFoundException;
import com.agrimarket.repository.EmailOtpRepository;
import com.agrimarket.repository.UserRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.util.HtmlUtils;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Instant;
import java.util.Locale;

/**
 * Forgot-password OTP flow. Reuses the sign-up Brevo HTTPS sender and the
 * {@code email_otps} table with purpose {@code PASSWORD_RESET} so the two
 * flows never collide.
 */
@Service
public class PasswordResetService {

    private final UserRepository userRepository;
    private final EmailOtpRepository otpRepository;
    private final PasswordEncoder passwordEncoder;
    private final OtpService otpService;
    private final TransactionTemplate transactionTemplate;

    public PasswordResetService(UserRepository userRepository,
                                EmailOtpRepository otpRepository,
                                PasswordEncoder passwordEncoder,
                                OtpService otpService,
                                PlatformTransactionManager transactionManager) {
        this.userRepository = userRepository;
        this.otpRepository = otpRepository;
        this.passwordEncoder = passwordEncoder;
        this.otpService = otpService;
        this.transactionTemplate = new TransactionTemplate(transactionManager);
    }

    public OtpSentResponse requestOtp(ForgotPasswordRequest request) {
        String email = normalizeEmail(request.email());
        User user = userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new ResourceNotFoundException("USER_NOT_FOUND",
                        "No account found with this email address."));
        if (user.getStatus() != AccountStatus.ACTIVE) {
            throw new ForbiddenOperationException("ACCOUNT_NOT_ACTIVE",
                    "This account is not active. Please contact support.");
        }

        String otp = OtpService.generateOtp();
        // Send first so a Brevo failure never leaves an undeliverable active code.
        otpService.sendOtpEmail(email, user.getName(),
                "Reset your AgriMarket password", buildResetHtmlEmail(user.getName(), otp));

        EmailOtp entity = new EmailOtp(
                email,
                OtpService.hashOtp(email, otp),
                Instant.now().plusSeconds(OtpService.OTP_EXPIRY_MINUTES * 60L),
                null,
                EmailOtp.PURPOSE_PASSWORD_RESET
        );
        transactionTemplate.executeWithoutResult(status -> {
            otpRepository.deleteByEmailAndPurpose(email, EmailOtp.PURPOSE_PASSWORD_RESET);
            otpRepository.save(entity);
        });

        return new OtpSentResponse(email, OtpService.OTP_EXPIRY_MINUTES * 60,
                OtpService.RESEND_AFTER_SECONDS);
    }

    @Transactional
    public MessageResponse resetPassword(ForgotPasswordResetRequest request) {
        String email = normalizeEmail(request.email());
        User user = userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new ResourceNotFoundException("USER_NOT_FOUND",
                        "No account found with this email address."));

        EmailOtp otp = otpRepository.findByEmailAndPurpose(email, EmailOtp.PURPOSE_PASSWORD_RESET)
                .orElseThrow(() -> new BadRequestException("OTP_NOT_FOUND",
                        "No password reset code found for this email. Please request a new one."));

        if (otp.getAttempts() >= OtpService.MAX_ATTEMPTS) {
            otpRepository.delete(otp);
            throw new BadRequestException("OTP_MAX_ATTEMPTS",
                    "Too many incorrect attempts. Please request a new verification code.");
        }
        if (otp.getExpiresAt().isBefore(Instant.now())) {
            otpRepository.delete(otp);
            throw new BadRequestException("OTP_EXPIRED",
                    "This verification code has expired. Please request a new one.");
        }

        String expectedHash = OtpService.hashOtp(email, request.otp());
        if (!MessageDigest.isEqual(
                otp.getOtpCode().getBytes(StandardCharsets.UTF_8),
                expectedHash.getBytes(StandardCharsets.UTF_8))) {
            int attempts = otp.getAttempts() + 1;
            otp.setAttempts(attempts);
            if (attempts >= OtpService.MAX_ATTEMPTS) {
                otpRepository.delete(otp);
                throw new BadRequestException("OTP_MAX_ATTEMPTS",
                        "Too many incorrect attempts. Please request a new verification code.");
            }
            otpRepository.save(otp);
            throw new BadRequestException("INVALID_OTP",
                    "Incorrect verification code. " + (OtpService.MAX_ATTEMPTS - attempts) + " attempts remaining.");
        }

        user.setPasswordHash(passwordEncoder.encode(request.newPassword()));
        userRepository.save(user);
        // Delete the used OTP so the code cannot be replayed.
        otpRepository.delete(otp);

        return new MessageResponse("Your password has been reset successfully. You can now sign in.");
    }

    private static String buildResetHtmlEmail(String name, String otp) {
        String safeName = HtmlUtils.htmlEscape(name);
        return """
                <!doctype html>
                <html lang="en">
                  <body style="margin:0;padding:24px;background:#f4f6f1;font-family:Arial,Helvetica,sans-serif;color:#17241e;">
                    <div style="max-width:480px;margin:0 auto;background:#ffffff;border:1px solid #e2e8e5;border-radius:16px;padding:32px;">
                      <p style="margin:0 0 8px;font-size:12px;font-weight:bold;letter-spacing:2px;color:#b45309;text-transform:uppercase;">AgriMarket</p>
                      <h1 style="margin:0 0 16px;font-size:22px;color:#041a12;">Reset your AgriMarket password</h1>
                      <p style="margin:0 0 20px;font-size:14px;line-height:1.6;color:#475569;">Hi %s, use the code below to choose a new password for your account.</p>
                      <div style="margin:0 0 20px;padding:20px;text-align:center;background:#ecfdf5;border:1px dashed #10b981;border-radius:12px;">
                        <span style="font-size:32px;font-weight:bold;letter-spacing:8px;color:#065f46;">%s</span>
                      </div>
                      <p style="margin:0 0 8px;font-size:13px;color:#475569;">This code expires in <strong>10 minutes</strong>.</p>
                      <p style="margin:0;font-size:12px;color:#94a3b8;">If you did not request a password reset, you can safely ignore this email.</p>
                    </div>
                  </body>
                </html>
                """.formatted(safeName, otp);
    }

    private static String normalizeEmail(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }
}
