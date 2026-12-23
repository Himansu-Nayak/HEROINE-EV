package com.heroine.ev.identity;

import com.heroine.ev.common.audit.AuditService;
import com.heroine.ev.common.exception.BadRequestException;
import com.heroine.ev.common.exception.ConflictException;
import com.heroine.ev.common.exception.UnauthorizedException;
import com.heroine.ev.common.security.HeroinePrincipal;
import com.heroine.ev.common.security.PasswordPolicyValidator;
import com.heroine.ev.common.security.RateLimiterService;
import com.heroine.ev.common.security.TokenHashUtil;
import com.heroine.ev.customer.Customer;
import com.heroine.ev.customer.CustomerRepository;
import com.heroine.ev.notification.EmailService;
import com.heroine.ev.notification.NotificationEventService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class AuthService {

    private static final int MAX_FAILED_ATTEMPTS = 5;
    private static final Duration LOCK_DURATION = Duration.ofMinutes(15);
    private static final Duration SESSION_TTL = Duration.ofDays(7);
    private static final Duration VERIFICATION_TTL = Duration.ofHours(24);
    private static final Duration RESET_TTL = Duration.ofMinutes(30);
    private static final Duration OTP_LOGIN_TTL = Duration.ofMinutes(10);
    private static final java.security.SecureRandom OTP_RANDOM = new java.security.SecureRandom();

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final CustomerRepository customerRepository;
    private final AuthSessionRepository sessionRepository;
    private final VerificationTokenRepository verificationTokenRepository;
    private final PasswordResetTokenRepository resetTokenRepository;
    private final UserInvitationRepository invitationRepository;
    private final PasswordEncoder passwordEncoder;
    private final PasswordPolicyValidator passwordPolicyValidator;
    private final RateLimiterService rateLimiter;
    private final EmailService emailService;
    private final NotificationEventService notificationEventService;
    private final AuditService auditService;
    private final String bootstrapSecret;

    public AuthService(
            UserRepository userRepository,
            RoleRepository roleRepository,
            CustomerRepository customerRepository,
            AuthSessionRepository sessionRepository,
            VerificationTokenRepository verificationTokenRepository,
            PasswordResetTokenRepository resetTokenRepository,
            UserInvitationRepository invitationRepository,
            PasswordEncoder passwordEncoder,
            PasswordPolicyValidator passwordPolicyValidator,
            RateLimiterService rateLimiter,
            EmailService emailService,
            NotificationEventService notificationEventService,
            AuditService auditService,
            @Value("${app.auth.bootstrap-secret:}") String bootstrapSecret
    ) {
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.customerRepository = customerRepository;
        this.sessionRepository = sessionRepository;
        this.verificationTokenRepository = verificationTokenRepository;
        this.resetTokenRepository = resetTokenRepository;
        this.invitationRepository = invitationRepository;
        this.passwordEncoder = passwordEncoder;
        this.passwordPolicyValidator = passwordPolicyValidator;
        this.rateLimiter = rateLimiter;
        this.emailService = emailService;
        this.notificationEventService = notificationEventService;
        this.auditService = auditService;
        this.bootstrapSecret = bootstrapSecret == null ? "" : bootstrapSecret.trim();
    }

    public static String normalizeEmail(String email) {
        return email == null ? "" : email.trim().toLowerCase(Locale.ROOT);
    }

    @Transactional
    public void register(AuthDtos.RegisterRequest req, String clientIp) {
        rateLimiter.checkLimit("register:" + clientIp, 10, 60);
        passwordPolicyValidator.validate(req.password());

        String normalized = normalizeEmail(req.email());
        if (userRepository.existsByNormalizedEmail(normalized)) {
            // Return identically to a fresh registration without creating a duplicate
            // or leaking account existence via status code or error message.
            return;
        }

        Role customerRole = roleRepository.findByCode("CUSTOMER")
                .orElseThrow(() -> new IllegalStateException("CUSTOMER role missing"));

        User user = new User();
        user.setFirstName(req.firstName().trim());
        user.setLastName(req.lastName().trim());
        user.setEmail(req.email().trim());
        user.setNormalizedEmail(normalized);
        if (req.phone() != null && !req.phone().isBlank()) {
            user.setPhone(req.phone().trim());
        }
        user.setPasswordHash(passwordEncoder.encode(req.password()));
        user.setStatus("PENDING_VERIFICATION");
        user.setEmailVerified(false);
        user.setPasswordChangedAt(Instant.now());
        user.getRoles().add(customerRole);
        user = userRepository.save(user);

        Customer customer = new Customer();
        customer.setUser(user);
        customer.setFullName((user.getFirstName() + " " + user.getLastName()).trim());
        customerRepository.save(customer);

        issueVerificationToken(user);
        auditService.log(user.getId(), "USER_REGISTERED", "USER", user.getId().toString(),
                "New customer account registered (pending email verification)");
    }

    @Transactional
    public void verifyEmail(String rawToken) {
        String hash = TokenHashUtil.sha256Hex(rawToken);
        VerificationToken vt = verificationTokenRepository.findByTokenHash(hash)
                .orElseThrow(() -> new BadRequestException("Invalid or expired verification token"));

        Instant now = Instant.now();
        if (verificationTokenRepository.markUsedIfValid(vt.getId(), now) != 1) {
            throw new BadRequestException("Invalid or expired verification token");
        }

        User user = vt.getUser();
        boolean firstActivation = !user.isEmailVerified() && "PENDING_VERIFICATION".equals(user.getStatus());
        user.setEmailVerified(true);
        if ("PENDING_VERIFICATION".equals(user.getStatus())) {
            user.setStatus("ACTIVE");
        }
        userRepository.save(user);
        if (firstActivation) {
            notificationEventService.queueWithIdempotency(
                    "WELCOME_EMAIL",
                    "EMAIL",
                    user.getEmail(),
                    "USER",
                    user.getId().toString(),
                    "{\"firstName\":\"" + user.getFirstName().replace("\"", "") + "\"}",
                    "welcome:" + user.getId()
            );
        }
        auditService.log(user.getId(), "EMAIL_VERIFIED", "USER", user.getId().toString(),
                "Customer email verified");
    }

    @Transactional
    public void resendVerification(String email, String clientIp) {
        rateLimiter.checkLimit("resend:" + clientIp, 5, 60);
        String normalized = normalizeEmail(email);
        userRepository.findByNormalizedEmail(normalized).ifPresent(user -> {
            if (!user.isEmailVerified() && "PENDING_VERIFICATION".equals(user.getStatus())) {
                issueVerificationToken(user);
                auditService.log(user.getId(), "VERIFICATION_RESENT", "USER", user.getId().toString(),
                        "Verification token re-issued");
            }
        });
    }

    public record LoginResult(String rawSessionToken, AuthDtos.AuthUserView user) {}

    @Transactional(noRollbackFor = UnauthorizedException.class)
    public LoginResult login(AuthDtos.LoginRequest req, String userAgent, String clientIp) {
        rateLimiter.checkLimit("login:" + clientIp, 15, 60);
        String normalized = normalizeEmail(req.email());

        User user = userRepository.findWithRolesByNormalizedEmail(normalized)
                .orElseThrow(() -> new UnauthorizedException("Invalid email or password"));

        Instant now = Instant.now();
        if (!user.isEmailVerified() || (!"ACTIVE".equals(user.getStatus()) && !"LOCKED".equals(user.getStatus()))) {
            auditService.log(user.getId(), "LOGIN_DENIED_STATUS", "USER", user.getId().toString(),
                    "Login denied due to account status=" + user.getStatus());
            throw new UnauthorizedException("Invalid email or password");
        }

        if (user.getLockedUntil() != null && user.getLockedUntil().isAfter(now)) {
            auditService.log(user.getId(), "LOGIN_BLOCKED_LOCKED", "USER", user.getId().toString(),
                    "Login attempt on temporarily locked account");
            throw new UnauthorizedException("Invalid email or password");
        }

        if (user.getPasswordHash() == null || !passwordEncoder.matches(req.password(), user.getPasswordHash())) {
            int attempts = user.getFailedLoginAttempts() + 1;
            user.setFailedLoginAttempts(attempts);
            if (attempts >= MAX_FAILED_ATTEMPTS) {
                user.setLockedUntil(now.plus(LOCK_DURATION));
                user.setStatus("LOCKED");
            }
            userRepository.save(user);
            auditService.log(user.getId(), "LOGIN_FAILED", "USER", user.getId().toString(),
                    "Invalid credentials");
            throw new UnauthorizedException("Invalid email or password");
        }

        // Clear any expired lock on successful password match
        user.setFailedLoginAttempts(0);
        user.setLockedUntil(null);
        user.setStatus("ACTIVE");
        user.setLastLoginAt(now);
        userRepository.save(user);

        String rawToken = TokenHashUtil.generateSecureToken();
        AuthSession session = new AuthSession();
        session.setUser(user);
        session.setTokenHash(TokenHashUtil.sha256Hex(rawToken));
        session.setUserAgent(userAgent != null && userAgent.length() > 250 ? userAgent.substring(0, 250) : userAgent);
        session.setIpHash(TokenHashUtil.sha256Hex(clientIp));
        session.setExpiresAt(now.plus(SESSION_TTL));
        session.setLastUsedAt(now);
        sessionRepository.save(session);

        auditService.log(user.getId(), "LOGIN_SUCCESS", "SESSION", session.getId().toString(),
                "Authenticated session created");

        return new LoginResult(rawToken, toUserView(user));
    }

    @Transactional
    public void requestOtpLogin(String email, String clientIp) {
        rateLimiter.checkLimit("otp-req:" + clientIp, 5, 60);
        String normalized = normalizeEmail(email);
        rateLimiter.checkLimit("otp-req-email:" + normalized, 5, 600);
        userRepository.findWithRolesByNormalizedEmail(normalized).ifPresent(user -> {
            if (user.isDemo() || !user.isEmailVerified() || !"ACTIVE".equals(user.getStatus())) {
                return;
            }
            Instant now = Instant.now();
            verificationTokenRepository.invalidateUnusedByUserId(user.getId(), now);
            String otpCode = String.valueOf(100000 + OTP_RANDOM.nextInt(900000));
            String scopedHash = TokenHashUtil.sha256Hex("OTP_LOGIN:" + normalized + ":" + otpCode);

            VerificationToken vt = new VerificationToken();
            vt.setUser(user);
            vt.setTokenHash(scopedHash);
            vt.setExpiresAt(now.plus(OTP_LOGIN_TTL));
            verificationTokenRepository.save(vt);

            emailService.sendLoginOtpEmail(user.getEmail(), user.getFirstName(), otpCode);
            notificationEventService.queue(
                    "LOGIN_OTP_REQUESTED",
                    "EMAIL",
                    user.getEmail(),
                    "USER",
                    user.getId().toString(),
                    "{\"purpose\":\"LOGIN_OTP\",\"expiresInMinutes\":10}"
            );
            auditService.log(user.getId(), "LOGIN_OTP_REQUESTED", "USER", user.getId().toString(),
                    "One-time login challenge created (code never logged)");
        });
    }

    @Transactional(noRollbackFor = UnauthorizedException.class)
    public LoginResult verifyOtpLogin(AuthDtos.OtpLoginVerifyRequest req, String userAgent, String clientIp) {
        rateLimiter.checkLimit("otp-verify:" + clientIp, 10, 60);
        String normalized = normalizeEmail(req.email());
        rateLimiter.checkLimit("otp-verify-email:" + normalized, 5, 600);
        String scopedHash = TokenHashUtil.sha256Hex("OTP_LOGIN:" + normalized + ":" + req.otpCode().trim());

        VerificationToken vt = verificationTokenRepository.findByTokenHash(scopedHash)
                .orElseThrow(() -> new UnauthorizedException("Invalid or expired verification code"));

        Instant now = Instant.now();
        if (verificationTokenRepository.markUsedIfValid(vt.getId(), now) != 1) {
            throw new UnauthorizedException("Invalid or expired verification code");
        }

        User user = userRepository.findWithRolesById(vt.getUser().getId())
                .orElseThrow(() -> new UnauthorizedException("Invalid or expired verification code"));

        if (!user.isEmailVerified() || !"ACTIVE".equals(user.getStatus())
                || (user.getLockedUntil() != null && user.getLockedUntil().isAfter(now))) {
            auditService.log(user.getId(), "LOGIN_OTP_DENIED_STATUS", "USER", user.getId().toString(),
                    "OTP login denied due to account status=" + user.getStatus());
            throw new UnauthorizedException("Invalid or expired verification code");
        }

        user.setFailedLoginAttempts(0);
        user.setLockedUntil(null);
        user.setLastLoginAt(now);
        userRepository.save(user);

        String rawToken = TokenHashUtil.generateSecureToken();
        AuthSession session = new AuthSession();
        session.setUser(user);
        session.setTokenHash(TokenHashUtil.sha256Hex(rawToken));
        session.setUserAgent(userAgent != null && userAgent.length() > 250 ? userAgent.substring(0, 250) : userAgent);
        session.setIpHash(TokenHashUtil.sha256Hex(clientIp));
        session.setExpiresAt(now.plus(SESSION_TTL));
        session.setLastUsedAt(now);
        sessionRepository.save(session);

        auditService.log(user.getId(), "LOGIN_OTP_SUCCESS", "SESSION", session.getId().toString(),
                "Authenticated session created via Email OTP");

        return new LoginResult(rawToken, toUserView(user));
    }

    @Transactional
    public void logout(String rawToken) {
        if (rawToken == null || rawToken.isBlank()) return;
        sessionRepository.findByTokenHash(TokenHashUtil.sha256Hex(rawToken)).ifPresent(session -> {
            if (session.getRevokedAt() == null) {
                session.setRevokedAt(Instant.now());
                sessionRepository.save(session);
                auditService.log(session.getUser().getId(), "LOGOUT", "SESSION", session.getId().toString(),
                        "Session revoked by user");
            }
        });
    }

    @Transactional
    public void logoutAll(UUID userId) {
        int count = sessionRepository.revokeAllForUser(userId, Instant.now());
        auditService.log(userId, "LOGOUT_ALL", "USER", userId.toString(),
                "Revoked " + count + " active session(s)");
    }

    @Transactional
    public void forgotPassword(String email, String clientIp) {
        rateLimiter.checkLimit("forgot:" + clientIp, 5, 60);
        String normalized = normalizeEmail(email);
        userRepository.findByNormalizedEmail(normalized).ifPresent(user -> {
            if (!"DISABLED".equals(user.getStatus()) && !"DELETED".equals(user.getStatus()) && !"SUSPENDED".equals(user.getStatus())) {
                String rawToken = TokenHashUtil.generateSecureToken();
                PasswordResetToken prt = new PasswordResetToken();
                prt.setUser(user);
                prt.setTokenHash(TokenHashUtil.sha256Hex(rawToken));
                prt.setExpiresAt(Instant.now().plus(RESET_TTL));
                resetTokenRepository.save(prt);

                emailService.sendPasswordResetEmail(user.getEmail(), user.getFirstName(), rawToken);
                auditService.log(user.getId(), "PASSWORD_RESET_REQUESTED", "USER", user.getId().toString(),
                        "Password reset token issued");
            }
        });
    }

    @Transactional
    public void resetPassword(AuthDtos.ResetPasswordRequest req, String clientIp) {
        rateLimiter.checkLimit("reset:" + clientIp, 10, 60);
        passwordPolicyValidator.validate(req.newPassword());

        PasswordResetToken prt = resetTokenRepository.findByTokenHash(TokenHashUtil.sha256Hex(req.token()))
                .orElseThrow(() -> new BadRequestException("Invalid or expired password reset token"));

        Instant now = Instant.now();
        if (resetTokenRepository.markUsedIfValid(prt.getId(), now) != 1) {
            throw new BadRequestException("Invalid or expired password reset token");
        }

        User user = prt.getUser();
        user.setPasswordHash(passwordEncoder.encode(req.newPassword()));
        user.setPasswordChangedAt(now);
        user.setFailedLoginAttempts(0);
        user.setLockedUntil(null);
        if ("LOCKED".equals(user.getStatus())) {
            user.setStatus("ACTIVE");
        }
        userRepository.save(user);

        resetTokenRepository.invalidateAllUnusedForUser(user.getId(), now);
        sessionRepository.revokeAllForUser(user.getId(), now);
        auditService.log(user.getId(), "PASSWORD_RESET_COMPLETED", "USER", user.getId().toString(),
                "Password updated and all sessions revoked");
    }

    @Transactional(readOnly = true)
    public AuthDtos.AuthUserView getCurrentUser(HeroinePrincipal principal) {
        User user = userRepository.findWithRolesById(principal.userId())
                .orElseThrow(() -> new UnauthorizedException("User not found"));
        return toUserView(user);
    }

    @Transactional(readOnly = true)
    public List<AuthDtos.SessionView> listActiveSessions(HeroinePrincipal principal) {
        return sessionRepository
                .findAllByUserIdAndRevokedAtIsNullAndExpiresAtAfterOrderByLastUsedAtDesc(
                        principal.userId(), Instant.now())
                .stream()
                .map(s -> new AuthDtos.SessionView(
                        s.getId(),
                        s.getUserAgent(),
                        s.getCreatedAt(),
                        s.getLastUsedAt(),
                        s.getExpiresAt(),
                        s.getId().equals(principal.sessionId())))
                .toList();
    }

    private void issueVerificationToken(User user) {
        String rawToken = TokenHashUtil.generateSecureToken();
        VerificationToken vt = new VerificationToken();
        vt.setUser(user);
        vt.setTokenHash(TokenHashUtil.sha256Hex(rawToken));
        vt.setExpiresAt(Instant.now().plus(VERIFICATION_TTL));
        verificationTokenRepository.save(vt);
        emailService.sendVerificationEmail(user.getEmail(), user.getFirstName(), rawToken);
    }

    @Transactional
    public AuthDtos.AuthUserView acceptInvitation(AuthDtos.AcceptInvitationRequest req, String clientIp) {
        rateLimiter.checkLimit("accept-invite:" + clientIp, 10, 60);
        passwordPolicyValidator.validate(req.password());

        String hash = TokenHashUtil.sha256Hex(req.token());
        UserInvitation invitation = invitationRepository.findByTokenHash(hash)
                .orElseThrow(() -> new BadRequestException("Invitation link is invalid or expired"));

        Instant now = Instant.now();
        int updated = invitationRepository.markAcceptedIfValid(invitation.getId(), now);
        if (updated == 0) {
            throw new BadRequestException("Invitation link is invalid or expired");
        }

        User user = userRepository.findWithRolesById(invitation.getUser().getId())
                .orElseThrow(() -> new BadRequestException("Invited user account not found"));

        user.setPasswordHash(passwordEncoder.encode(req.password()));
        user.setStatus("ACTIVE");
        user.setEmailVerified(true);
        user.setFailedLoginAttempts(0);
        user.setLockedUntil(null);
        userRepository.save(user);

        auditService.log(user.getId(), "USER_INVITATION_ACCEPTED", "USER", user.getId().toString(),
                "Invited user completed initial password setup");
        return toUserView(user);
    }

    @Transactional
    public AuthDtos.AuthUserView bootstrapFirstOwner(AuthDtos.BootstrapOwnerRequest req, String clientIp) {
        rateLimiter.checkLimit("bootstrap-owner:" + clientIp, 3, 3600);
        if (userRepository.countNonDemoByRoleCode("OWNER") > 0) {
            throw new ConflictException("Initial OWNER account has already been provisioned");
        }
        if (!bootstrapSecret.isEmpty()) {
            String supplied = req.bootstrapKey() == null ? "" : req.bootstrapKey().trim();
            if (!MessageDigest.isEqual(
                    bootstrapSecret.getBytes(StandardCharsets.UTF_8),
                    supplied.getBytes(StandardCharsets.UTF_8))) {
                throw new UnauthorizedException("Invalid owner bootstrap key");
            }
        }
        passwordPolicyValidator.validate(req.password());

        String normalized = normalizeEmail(req.email());
        if (userRepository.existsByNormalizedEmail(normalized)) {
            throw new ConflictException("An account with this email already exists");
        }

        Role ownerRole = roleRepository.findByCode("OWNER")
                .orElseThrow(() -> new IllegalStateException("OWNER role missing"));

        User owner = new User();
        owner.setFirstName(req.firstName().trim());
        owner.setLastName(req.lastName().trim());
        owner.setEmail(req.email().trim());
        owner.setNormalizedEmail(normalized);
        owner.setPhone(req.phone().trim());
        owner.setPasswordHash(passwordEncoder.encode(req.password()));
        owner.setStatus("ACTIVE");
        owner.setEmailVerified(true);
        owner.setDemo(false);
        owner.getRoles().add(ownerRole);
        userRepository.save(owner);

        auditService.log(owner.getId(), "OWNER_BOOTSTRAPPED", "USER", owner.getId().toString(),
                "Initial platform OWNER provisioned via one-time bootstrap");
        return toUserView(owner);
    }

    public static AuthDtos.AuthUserView toUserView(User user) {
        Set<String> roles = user.getRoles().stream().map(Role::getCode).collect(Collectors.toSet());
        Set<String> perms = user.getRoles().stream()
                .flatMap(r -> r.getPermissions().stream())
                .map(Permission::getCode)
                .collect(Collectors.toSet());
        return new AuthDtos.AuthUserView(
                user.getId(),
                user.getFirstName(),
                user.getLastName(),
                user.getEmail(),
                user.getPhone(),
                user.getStatus(),
                user.isEmailVerified(),
                roles,
                perms,
                user.getLastLoginAt(),
                user.isDemo()
        );
    }
}
