package com.agrimarket.service;

import com.agrimarket.config.AppProperties;
import com.agrimarket.dto.auth.AuthResponse;
import com.agrimarket.dto.auth.LoginRequest;
import com.agrimarket.dto.auth.RegisterRequest;
import com.agrimarket.dto.auth.UserSummary;
import com.agrimarket.entity.User;
import com.agrimarket.enums.AccountStatus;
import com.agrimarket.enums.Role;
import com.agrimarket.exception.BadRequestException;
import com.agrimarket.exception.ConflictException;
import com.agrimarket.exception.ForbiddenOperationException;
import com.agrimarket.exception.UnauthorizedException;
import com.agrimarket.mapper.UserMapper;
import com.agrimarket.repository.UserRepository;
import com.agrimarket.security.JwtService;
import com.agrimarket.security.UserPrincipal;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Locale;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;
    private final AppProperties properties;

    public AuthService(UserRepository userRepository,
                       PasswordEncoder passwordEncoder,
                       AuthenticationManager authenticationManager,
                       JwtService jwtService,
                       AppProperties properties) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.authenticationManager = authenticationManager;
        this.jwtService = jwtService;
        this.properties = properties;
    }

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        if (request.role() == Role.ADMIN) {
            throw new BadRequestException("ROLE_NOT_ALLOWED",
                    "Admin accounts cannot be self-registered.");
        }

        String email = normalizeEmail(request.email());
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw new ConflictException("EMAIL_IN_USE",
                    "An account with this email already exists.");
        }

        boolean pendingApproval = request.role() == Role.FARMER
                && properties.getMarketplace().isFarmerRequiresApproval();

        User user = new User();
        user.setName(request.name().trim());
        user.setEmail(email);
        user.setPasswordHash(passwordEncoder.encode(request.password()));
        user.setPhone(blankToNull(request.phone()));
        user.setRole(request.role());
        user.setStatus(pendingApproval ? AccountStatus.PENDING : AccountStatus.ACTIVE);
        user.setFarmName(blankToNull(request.farmName()));
        user.setFarmAddress(blankToNull(request.farmAddress()));
        user.setCity(blankToNull(request.city()));
        user.setState(blankToNull(request.state()));

        User saved = userRepository.save(user);

        if (saved.getStatus() != AccountStatus.ACTIVE) {
            // No token until an admin approves the account.
            return new AuthResponse(null, null, 0, UserMapper.toSummary(saved));
        }
        return issueToken(saved);
    }

    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest request) {
        String email = normalizeEmail(request.email());

        try {
            authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(email, request.password()));
        } catch (AuthenticationException ex) {
            throw new UnauthorizedException("INVALID_CREDENTIALS", "Invalid email or password.");
        }

        User user = userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new UnauthorizedException("INVALID_CREDENTIALS", "Invalid email or password."));

        if (user.getStatus() != AccountStatus.ACTIVE) {
            String code = user.getStatus() == AccountStatus.PENDING
                    ? "ACCOUNT_PENDING"
                    : "ACCOUNT_BLOCKED";
            throw new ForbiddenOperationException(code,
                    "Your account is not active. Please contact the administrator.");
        }

        return issueToken(user);
    }

    @Transactional(readOnly = true)
    public UserSummary me(UserPrincipal principal) {
        User user = userRepository.findById(principal.id())
                .orElseThrow(() -> new UnauthorizedException("UNAUTHENTICATED", "Session is no longer valid."));
        return UserMapper.toSummary(user);
    }

    private AuthResponse issueToken(User user) {
        String token = jwtService.generateToken(user);
        return new AuthResponse(token, "Bearer", jwtService.getExpirationSeconds(), UserMapper.toSummary(user));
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
}
