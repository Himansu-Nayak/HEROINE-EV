package com.heroine.ev.admin;

import com.heroine.ev.common.audit.AuditLog;
import com.heroine.ev.common.audit.AuditLogRepository;
import com.heroine.ev.common.audit.AuditService;
import com.heroine.ev.common.exception.BadRequestException;
import com.heroine.ev.common.exception.ConflictException;
import com.heroine.ev.common.exception.ResourceNotFoundException;
import com.heroine.ev.common.security.HeroinePrincipal;
import com.heroine.ev.common.security.RateLimiterService;
import com.heroine.ev.common.security.TokenHashUtil;
import com.heroine.ev.dealer.DealerRepository;
import com.heroine.ev.erp.DemoWorkspaceService;
import com.heroine.ev.identity.AuthDtos;
import com.heroine.ev.identity.AuthService;
import com.heroine.ev.identity.AuthSessionRepository;
import com.heroine.ev.identity.Role;
import com.heroine.ev.identity.RoleRepository;
import com.heroine.ev.identity.User;
import com.heroine.ev.identity.UserInvitation;
import com.heroine.ev.identity.UserInvitationRepository;
import com.heroine.ev.identity.UserRepository;
import com.heroine.ev.notification.EmailService;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;
import org.springframework.data.domain.PageRequest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.Instant;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;

@Service
public class AdminUserManagementService {

    private static final Duration INVITATION_TTL = Duration.ofHours(24);
    private static final Set<String> PRIVILEGED_ROLES = Set.of("OWNER", "SUPER_ADMIN", "ADMIN");
    private static final Set<String> ALLOWED_STATUSES = Set.of("ACTIVE", "SUSPENDED", "DISABLED");

    public record RoleView(UUID id, String code, String name, String description) {}

    public record InviteUserRequest(
            @NotBlank @Size(max = 80) String firstName,
            @NotBlank @Size(max = 80) String lastName,
            @NotBlank @Email @Size(max = 180) String email,
            @Size(max = 32) String phone,
            @NotEmpty Set<String> roleCodes,
            UUID dealerId,
            UUID distributorId
    ) {}

    public record UpdateUserRolesRequest(
            @NotEmpty Set<String> roleCodes,
            UUID dealerId,
            UUID distributorId
    ) {}

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final UserInvitationRepository invitationRepository;
    private final AuthSessionRepository sessionRepository;
    private final AuditLogRepository auditLogRepository;
    private final DealerRepository dealerRepository;
    private final AuditService auditService;
    private final EmailService emailService;
    private final PasswordEncoder passwordEncoder;
    private final RateLimiterService rateLimiter;
    private final JdbcTemplate jdbc;

    public AdminUserManagementService(
            UserRepository userRepository,
            RoleRepository roleRepository,
            UserInvitationRepository invitationRepository,
            AuthSessionRepository sessionRepository,
            AuditLogRepository auditLogRepository,
            DealerRepository dealerRepository,
            AuditService auditService,
            EmailService emailService,
            PasswordEncoder passwordEncoder,
            RateLimiterService rateLimiter,
            JdbcTemplate jdbc
    ) {
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.invitationRepository = invitationRepository;
        this.sessionRepository = sessionRepository;
        this.auditLogRepository = auditLogRepository;
        this.dealerRepository = dealerRepository;
        this.auditService = auditService;
        this.emailService = emailService;
        this.passwordEncoder = passwordEncoder;
        this.rateLimiter = rateLimiter;
        this.jdbc = jdbc;
    }

    @Transactional(readOnly = true)
    public List<AuthDtos.AuthUserView> listUsers(String q, String role, String status, HeroinePrincipal actor) {
        if (actor.demo()) {
            return List.of(
                    new AuthDtos.AuthUserView(UUID.fromString("00000000-0000-4000-8000-00000000d001"),
                            "Demo", "Admin", "demo.admin@heroineev.com", null, "ACTIVE", true, true,
                            Set.of("ADMIN"), Set.of(), null),
                    new AuthDtos.AuthUserView(UUID.fromString("00000000-0000-4000-8000-00000000d002"),
                            "Demo", "Finance", "demo.finance@heroineev.com", null, "ACTIVE", true, true,
                            Set.of("FINANCE_ACCOUNTANT"), Set.of(), null),
                    new AuthDtos.AuthUserView(UUID.fromString("00000000-0000-4000-8000-00000000d003"),
                            "Demo", "Inventory", "demo.inventory@heroineev.com", null, "ACTIVE", true, true,
                            Set.of("INVENTORY_MANAGER"), Set.of(), null),
                    new AuthDtos.AuthUserView(UUID.fromString("00000000-0000-4000-8000-00000000d004"),
                            "Demo", "Dealer", "demo.dealer@heroineev.com", null, "ACTIVE", true, true,
                            Set.of("DEALER_ADMIN"), Set.of(), null),
                    new AuthDtos.AuthUserView(UUID.fromString("00000000-0000-4000-8000-00000000d005"),
                            "Demo", "Distributor", "demo.distributor@heroineev.com", null, "ACTIVE", true, true,
                            Set.of("DISTRIBUTOR"), Set.of(), null),
                    new AuthDtos.AuthUserView(UUID.fromString("00000000-0000-4000-8000-00000000d006"),
                            "Demo", "Customer", "demo.customer@heroineev.com", null, "ACTIVE", true, true,
                            Set.of("CUSTOMER"), Set.of(), null)
            );
        }

        String search = q == null ? "" : q.trim().toLowerCase(Locale.ROOT);
        String roleFilter = role == null ? "" : role.trim().toUpperCase(Locale.ROOT);
        String statusFilter = status == null ? "" : status.trim().toUpperCase(Locale.ROOT);

        return userRepository.findAll().stream()
                .filter(u -> {
                    if (!search.isEmpty()) {
                        String fullName = (u.getFirstName() + " " + u.getLastName()).toLowerCase(Locale.ROOT);
                        if (!fullName.contains(search) && !u.getEmail().toLowerCase(Locale.ROOT).contains(search)) {
                            return false;
                        }
                    }
                    if (!roleFilter.isEmpty() && u.getRoles().stream().noneMatch(r -> r.getCode().equalsIgnoreCase(roleFilter))) {
                        return false;
                    }
                    if (!statusFilter.isEmpty() && !statusFilter.equalsIgnoreCase(u.getStatus())) {
                        return false;
                    }
                    return true;
                })
                .map(AuthService::toUserView)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<RoleView> listRoles() {
        return roleRepository.findAll().stream()
                .map(r -> new RoleView(r.getId(), r.getCode(), r.getName(), r.getDescription()))
                .toList();
    }

    @Transactional
    public AuthDtos.AuthUserView inviteUser(InviteUserRequest req, HeroinePrincipal actor) {
        if (actor.demo()) {
            throw new AccessDeniedException(DemoWorkspaceService.DEMO_BANNER + ": Demo accounts cannot invite real users");
        }
        rateLimiter.checkLimit("admin-invite:" + actor.userId(), 20, 3600);

        String normalized = AuthService.normalizeEmail(req.email());
        if (userRepository.existsByNormalizedEmail(normalized)) {
            throw new ConflictException("An account with this email already exists");
        }

        Set<Role> resolvedRoles = resolveAndAuthorizeRoles(req.roleCodes(), actor, null);
        validateEntityLinks(resolvedRoles, req.dealerId(), req.distributorId());

        User user = new User();
        user.setFirstName(req.firstName().trim());
        user.setLastName(req.lastName().trim());
        user.setEmail(req.email().trim());
        user.setNormalizedEmail(normalized);
        user.setPhone(req.phone() == null || req.phone().isBlank() ? null : req.phone().trim());
        // Unusable random placeholder hash until invited user sets their own password
        user.setPasswordHash(passwordEncoder.encode(TokenHashUtil.generateSecureToken()));
        user.setStatus("INVITED");
        user.setEmailVerified(false);
        user.setDemo(false);
        user.setRoles(resolvedRoles);
        userRepository.save(user);

        linkDistributorIfNeeded(user, resolvedRoles, req.distributorId());
        issueAndSendInvitation(user, actor.userId(), resolvedRoles);

        auditService.log(actor.userId(), "ADMIN_USER_INVITED", "USER", user.getId().toString(),
                "Invited user with roles " + resolvedRoles.stream().map(Role::getCode).toList());
        return AuthService.toUserView(user);
    }

    @Transactional
    public AuthDtos.AuthUserView updateRoles(UUID targetUserId, UpdateUserRolesRequest req, HeroinePrincipal actor) {
        if (actor.demo()) {
            throw new AccessDeniedException(DemoWorkspaceService.DEMO_BANNER + ": Demo accounts cannot modify real user roles");
        }
        User target = userRepository.findWithRolesById(targetUserId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        if (target.isDemo() && req.roleCodes().stream().anyMatch(c -> "OWNER".equalsIgnoreCase(c.trim()))) {
            throw new BadRequestException("Demo accounts cannot be granted OWNER privileges");
        }

        Set<Role> nextRoles = resolveAndAuthorizeRoles(req.roleCodes(), actor, target);
        validateEntityLinks(nextRoles, req.dealerId(), req.distributorId());

        boolean wasOwner = target.getRoles().stream().anyMatch(r -> "OWNER".equals(r.getCode()));
        boolean willBeOwner = nextRoles.stream().anyMatch(r -> "OWNER".equals(r.getCode()));
        if (wasOwner && !willBeOwner && !target.isDemo()) {
            if (userRepository.countActiveNonDemoByRoleCode("OWNER") <= 1) {
                throw new BadRequestException("Cannot remove OWNER role from the last active platform OWNER");
            }
        }

        target.setRoles(nextRoles);
        userRepository.save(target);
        linkDistributorIfNeeded(target, nextRoles, req.distributorId());
        sessionRepository.revokeAllForUser(target.getId(), Instant.now());

        auditService.log(actor.userId(), "ADMIN_USER_ROLES_UPDATED", "USER", target.getId().toString(),
                "Roles updated to " + nextRoles.stream().map(Role::getCode).toList());
        return AuthService.toUserView(target);
    }

    @Transactional
    public void resendInvitation(UUID targetUserId, HeroinePrincipal actor) {
        if (actor.demo()) {
            throw new AccessDeniedException(DemoWorkspaceService.DEMO_BANNER + ": Demo accounts cannot send real emails");
        }
        rateLimiter.checkLimit("admin-resend-invite:" + actor.userId(), 20, 3600);
        User target = userRepository.findWithRolesById(targetUserId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        if (!"INVITED".equals(target.getStatus())) {
            throw new BadRequestException("Only INVITED accounts can receive a new invitation link");
        }

        invitationRepository.invalidatePendingByUserId(target.getId(), Instant.now());
        issueAndSendInvitation(target, actor.userId(), target.getRoles());

        auditService.log(actor.userId(), "ADMIN_INVITATION_RESENT", "USER", target.getId().toString(),
                "Invitation resent");
    }

    @Transactional
    public void revokeSessions(UUID targetUserId, HeroinePrincipal actor) {
        if (actor.demo()) {
            throw new AccessDeniedException(DemoWorkspaceService.DEMO_BANNER + ": Demo accounts cannot revoke real sessions");
        }
        User target = userRepository.findWithRolesById(targetUserId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        sessionRepository.revokeAllForUser(target.getId(), Instant.now());
        auditService.log(actor.userId(), "ADMIN_USER_SESSIONS_REVOKED", "USER", target.getId().toString(),
                "All active sessions revoked by administrator");
    }

    @Transactional
    public AuthDtos.AuthUserView updateStatus(UUID targetUserId, String statusRaw, HeroinePrincipal actor) {
        if (actor.demo()) {
            throw new AccessDeniedException(DemoWorkspaceService.DEMO_BANNER + ": Demo accounts cannot modify real user status");
        }
        String nextStatus = statusRaw.trim().toUpperCase(Locale.ROOT);
        if (!ALLOWED_STATUSES.contains(nextStatus)) {
            throw new BadRequestException("Unsupported status: " + nextStatus);
        }
        if (targetUserId.equals(actor.userId()) && !"ACTIVE".equals(nextStatus)) {
            throw new BadRequestException("Administrators cannot disable or suspend their own account");
        }
        User target = userRepository.findWithRolesById(targetUserId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        boolean isOwner = target.getRoles().stream().anyMatch(r -> "OWNER".equals(r.getCode()));
        if (isOwner && !"ACTIVE".equals(nextStatus) && !target.isDemo()) {
            if (userRepository.countActiveNonDemoByRoleCode("OWNER") <= 1) {
                throw new BadRequestException("Cannot disable or suspend the last active platform OWNER");
            }
        }
        if (isOwner && !actor.roles().contains("OWNER")) {
            throw new AccessDeniedException("Only an OWNER can change the status of an OWNER account");
        }

        target.setStatus(nextStatus);
        userRepository.save(target);
        if (!"ACTIVE".equals(nextStatus)) {
            sessionRepository.revokeAllForUser(target.getId(), Instant.now());
        }
        auditService.log(actor.userId(), "ADMIN_USER_STATUS_UPDATED", "USER", target.getId().toString(),
                "Status changed to " + nextStatus);
        return AuthService.toUserView(target);
    }

    @Transactional(readOnly = true)
    public List<AuditLog> userAuditHistory(UUID targetUserId, HeroinePrincipal actor) {
        if (actor.demo()) {
            return List.of();
        }
        return auditLogRepository.findAllByEntityTypeOrderByCreatedAtDesc("USER", PageRequest.of(0, 100))
                .getContent().stream()
                .filter(log -> targetUserId.toString().equals(log.getEntityId()))
                .toList();
    }

    private Set<Role> resolveAndAuthorizeRoles(Set<String> roleCodes, HeroinePrincipal actor, User existingTarget) {
        boolean actorIsOwner = actor.roles().contains("OWNER");
        boolean actorIsAdmin = actorIsOwner || actor.roles().contains("SUPER_ADMIN") || actor.roles().contains("ADMIN");
        if (!actorIsAdmin) {
            throw new AccessDeniedException("Platform administrator or OWNER role required");
        }

        Set<Role> resolved = new HashSet<>();
        for (String rawCode : roleCodes) {
            String code = rawCode == null ? "" : rawCode.trim().toUpperCase(Locale.ROOT);
            Role role = roleRepository.findByCode(code)
                    .orElseThrow(() -> new BadRequestException("Unknown role code: " + code));
            if (PRIVILEGED_ROLES.contains(code) && !actorIsOwner) {
                boolean alreadyHasRole = existingTarget != null && existingTarget.getRoles().stream()
                        .anyMatch(r -> r.getCode().equals(code));
                if (!alreadyHasRole) {
                    throw new AccessDeniedException("Only an OWNER may grant privileged role: " + code);
                }
            }
            resolved.add(role);
        }
        if (existingTarget != null && !actorIsOwner) {
            boolean targetHadOwner = existingTarget.getRoles().stream().anyMatch(r -> "OWNER".equals(r.getCode()));
            if (targetHadOwner) {
                throw new AccessDeniedException("Only an OWNER may modify an OWNER account's roles");
            }
        }
        return resolved;
    }

    private void validateEntityLinks(Set<Role> roles, UUID dealerId, UUID distributorId) {
        boolean hasDealerRole = roles.stream().anyMatch(r -> "DEALER_ADMIN".equals(r.getCode()));
        if (hasDealerRole && dealerId != null && !dealerRepository.existsById(dealerId)) {
            throw new BadRequestException("Linked dealer does not exist");
        }
        boolean hasDistributorRole = roles.stream().anyMatch(r -> "DISTRIBUTOR".equals(r.getCode()));
        if (hasDistributorRole && distributorId != null) {
            Integer count = jdbc.queryForObject(
                    "SELECT COUNT(*) FROM distributors WHERE id = ?",
                    Integer.class,
                    distributorId
            );
            if (count == null || count == 0) {
                throw new BadRequestException("Linked distributor does not exist");
            }
        }
    }

    private void linkDistributorIfNeeded(User user, Set<Role> roles, UUID distributorId) {
        boolean hasDistributor = roles.stream().anyMatch(r -> "DISTRIBUTOR".equals(r.getCode()));
        if (hasDistributor && distributorId != null) {
            jdbc.update(
                    "INSERT INTO distributor_users (id, distributor_id, user_id, active, created_at) " +
                    "VALUES (?, ?, ?, TRUE, NOW()) " +
                    "ON CONFLICT (distributor_id, user_id) DO UPDATE SET active = TRUE",
                    UUID.randomUUID(), distributorId, user.getId()
            );
        }
    }

    private void issueAndSendInvitation(User user, UUID invitedBy, Set<Role> roles) {
        String rawToken = TokenHashUtil.generateSecureToken();
        UserInvitation invitation = new UserInvitation();
        invitation.setUser(user);
        invitation.setTokenHash(TokenHashUtil.sha256Hex(rawToken));
        invitation.setInvitedBy(invitedBy);
        invitation.setExpiresAt(Instant.now().plus(INVITATION_TTL));
        invitationRepository.save(invitation);

        String roleSummary = String.join(", ", roles.stream().map(Role::getCode).toList());
        emailService.sendInvitationEmail(user.getEmail(), user.getFirstName(), roleSummary, rawToken);
    }
}
