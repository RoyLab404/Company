package com.company.app.security.auth;

import com.company.app.common.BusinessRuleException;
import com.company.app.security.CurrentUser;
import com.company.app.security.JwtService;
import com.company.app.security.audit.AuditLogService;
import com.company.app.security.user.UserAccount;
import com.company.app.security.user.UserAccountRepository;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;

@Service
public class AuthService {

    private static final SecureRandom SECURE_RANDOM = new SecureRandom();

    private final UserAccountRepository userAccountRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final AuditLogService auditLogService;
    private final long refreshExpirationMs;

    public AuthService(
            UserAccountRepository userAccountRepository,
            RefreshTokenRepository refreshTokenRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService,
            AuditLogService auditLogService,
            @Value("${app.jwt.refresh-expiration-ms:604800000}") long refreshExpirationMs
    ) {
        this.userAccountRepository = userAccountRepository;
        this.refreshTokenRepository = refreshTokenRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.auditLogService = auditLogService;
        this.refreshExpirationMs = refreshExpirationMs;
    }

    @Transactional
    public LoginResponse login(LoginRequest request) {
        UserAccount account = userAccountRepository.findByUsername(request.username().trim())
                .orElseThrow(() -> new BadCredentialsException("Invalid username or password"));

        if (!account.isEnabled() || !passwordEncoder.matches(request.password(), account.getPasswordHash())) {
            throw new BadCredentialsException("Invalid username or password");
        }

        LoginResponse response = issueSession(account);
        auditLogService.recordAllowed("LOGIN_SUCCESS", "UserAccount", account.getId().toString(),
                "User logged in: " + account.getUsername());
        return response;
    }

    @Transactional
    public LoginResponse refresh(String rawRefreshToken) {
        if (rawRefreshToken == null || rawRefreshToken.isBlank()) {
            throw new BadCredentialsException("Refresh token is required");
        }
        String hash = sha256(rawRefreshToken.trim());
        RefreshToken existing = refreshTokenRepository.findByTokenHash(hash)
                .orElseThrow(() -> new BadCredentialsException("Invalid refresh token"));

        if (existing.isRevoked() || existing.getExpiresAt().isBefore(Instant.now())) {
            throw new BadCredentialsException("Refresh token expired or revoked");
        }

        existing.setRevoked(true);
        refreshTokenRepository.save(existing);

        UserAccount account = userAccountRepository.findById(existing.getUserId())
                .orElseThrow(() -> new BadCredentialsException("Account not found"));
        if (!account.isEnabled()) {
            throw new BadCredentialsException("Account disabled");
        }

        return issueSession(account);
    }

    @Transactional
    public void logout(CurrentUser currentUser, String rawRefreshToken) {
        if (rawRefreshToken != null && !rawRefreshToken.isBlank()) {
            refreshTokenRepository.findByTokenHash(sha256(rawRefreshToken.trim()))
                    .ifPresent(rt -> {
                        rt.setRevoked(true);
                        refreshTokenRepository.save(rt);
                    });
        }
        if (currentUser != null) {
            refreshTokenRepository.findByUserIdAndRevokedFalse(currentUser.userId())
                    .forEach(rt -> {
                        rt.setRevoked(true);
                        refreshTokenRepository.save(rt);
                    });
            auditLogService.recordAllowed("LOGOUT", "UserAccount", currentUser.userId().toString(),
                    "User logged out: " + currentUser.username());
        }
    }

    @Transactional
    public void changePassword(CurrentUser currentUser, ChangePasswordRequest request) {
        UserAccount account = userAccountRepository.findById(currentUser.userId())
                .orElseThrow(() -> new BusinessRuleException("User account not found"));

        if (!passwordEncoder.matches(request.currentPassword(), account.getPasswordHash())) {
            throw new BusinessRuleException("Mật khẩu hiện tại không đúng");
        }
        if (request.currentPassword().equals(request.newPassword())) {
            throw new BusinessRuleException("Mật khẩu mới phải khác mật khẩu hiện tại");
        }

        account.setPasswordHash(passwordEncoder.encode(request.newPassword()));
        userAccountRepository.save(account);

        refreshTokenRepository.findByUserIdAndRevokedFalse(account.getId())
                .forEach(rt -> {
                    rt.setRevoked(true);
                    refreshTokenRepository.save(rt);
                });

        auditLogService.recordAllowed("PASSWORD_CHANGED", "UserAccount", account.getId().toString(),
                "Password changed for " + account.getUsername());
    }

    private LoginResponse issueSession(UserAccount account) {
        CurrentUser user = new CurrentUser(
                account.getId(),
                account.getUsername(),
                account.getRole(),
                account.getEmployeeId(),
                account.getDepartmentId()
        );
        String accessToken = jwtService.generateToken(account);

        byte[] randomBytes = new byte[36];
        SECURE_RANDOM.nextBytes(randomBytes);
        String rawRefreshToken = Base64.getUrlEncoder().withoutPadding().encodeToString(randomBytes);

        RefreshToken tokenEntity = new RefreshToken();
        tokenEntity.setUserId(account.getId());
        tokenEntity.setTokenHash(sha256(rawRefreshToken));
        tokenEntity.setExpiresAt(Instant.now().plusMillis(refreshExpirationMs));
        tokenEntity.setRevoked(false);
        refreshTokenRepository.save(tokenEntity);

        return new LoginResponse(accessToken, rawRefreshToken, "Bearer", user);
    }

    private String sha256(String input) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            return HexFormat.of().formatHex(digest.digest(input.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 unavailable", e);
        }
    }

    public record RefreshRequest(@NotBlank(message = "refreshToken is required") String refreshToken) {
    }

    public record LogoutRequest(String refreshToken) {
    }

    public record ChangePasswordRequest(
            @NotBlank(message = "Current password is required") String currentPassword,
            @NotBlank(message = "New password is required")
            @Size(min = 6, message = "New password must be at least 6 characters")
            String newPassword
    ) {
    }
}
