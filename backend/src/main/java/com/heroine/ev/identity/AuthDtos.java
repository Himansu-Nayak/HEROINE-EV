package com.heroine.ev.identity;

import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.util.Set;
import java.util.UUID;

public final class AuthDtos {

    private AuthDtos() {}

    public record RegisterRequest(
            @NotBlank @Size(min = 1, max = 80) String firstName,
            @NotBlank @Size(min = 1, max = 80) String lastName,
            @NotBlank @Email @Size(max = 255) String email,
            @Size(max = 32) String phone,
            @NotBlank @Size(min = 8, max = 72) String password,
            @AssertTrue(message = "Terms and privacy policy must be accepted") boolean acceptTerms
    ) {}

    public record LoginRequest(
            @NotBlank @Email String email,
            @NotBlank String password
    ) {}

    public record VerifyEmailRequest(@NotBlank String token) {}

    public record ResendVerificationRequest(@NotBlank @Email String email) {}

    public record ForgotPasswordRequest(@NotBlank @Email String email) {}

    public record ResetPasswordRequest(
            @NotBlank String token,
            @NotBlank @Size(min = 8, max = 72) String newPassword
    ) {}

    public record OtpLoginRequest(
            @NotBlank @Email String email
    ) {}

    public record OtpLoginVerifyRequest(
            @NotBlank @Email String email,
            @NotBlank @jakarta.validation.constraints.Pattern(regexp = "^\\d{6}$", message = "6-digit OTP is required") String otpCode
    ) {}

    public record AcceptInvitationRequest(
            @NotBlank String token,
            @NotBlank @Size(min = 8, max = 72) String password
    ) {}

    public record BootstrapOwnerRequest(
            @NotBlank @Size(min = 1, max = 80) String firstName,
            @NotBlank @Size(min = 1, max = 80) String lastName,
            @NotBlank @Email @Size(max = 255) String email,
            @Size(max = 32) String phone,
            @NotBlank @Size(min = 8, max = 72) String password,
            String bootstrapKey
    ) {}

    public record AuthUserView(
            UUID id,
            String firstName,
            String lastName,
            String email,
            String phone,
            String status,
            boolean emailVerified,
            Set<String> roles,
            Set<String> permissions,
            Instant lastLoginAt,
            boolean demo
    ) {
        public AuthUserView(
                UUID id, String firstName, String lastName, String email, String phone,
                String status, boolean emailVerified, Set<String> roles, Set<String> permissions, Instant lastLoginAt
        ) {
            this(id, firstName, lastName, email, phone, status, emailVerified, roles, permissions, lastLoginAt, false);
        }
    }

    public record SessionView(
            UUID id,
            String userAgent,
            Instant createdAt,
            Instant lastUsedAt,
            Instant expiresAt,
            boolean current
    ) {}
}
