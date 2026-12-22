package com.heroine.ev.admin;

import com.heroine.ev.common.audit.AuditLog;
import com.heroine.ev.common.audit.AuditLogRepository;
import com.heroine.ev.common.audit.AuditService;
import com.heroine.ev.common.exception.BadRequestException;
import com.heroine.ev.common.exception.ResourceNotFoundException;
import com.heroine.ev.common.response.ApiResponse;
import com.heroine.ev.common.security.HeroinePrincipal;
import com.heroine.ev.identity.AuthDtos;
import com.heroine.ev.identity.AuthService;
import com.heroine.ev.identity.AuthSessionRepository;
import com.heroine.ev.identity.User;
import com.heroine.ev.identity.UserRepository;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.util.List;
import java.util.Set;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/admin")
@Tag(name = "Admin Identity", description = "RBAC-protected administrative user & audit endpoints")
public class AdminController {

    private static final Set<String> ALLOWED_STATUSES = Set.of("ACTIVE", "SUSPENDED", "DISABLED");

    public record UpdateStatusRequest(@NotBlank String status) {}

    private final UserRepository userRepository;
    private final AuthSessionRepository sessionRepository;
    private final AuditLogRepository auditLogRepository;
    private final AuditService auditService;

    public AdminController(
            UserRepository userRepository,
            AuthSessionRepository sessionRepository,
            AuditLogRepository auditLogRepository,
            AuditService auditService
    ) {
        this.userRepository = userRepository;
        this.sessionRepository = sessionRepository;
        this.auditLogRepository = auditLogRepository;
        this.auditService = auditService;
    }

    @GetMapping("/users")
    @PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN') and hasAuthority('ADMIN_USER_READ')")
    @Operation(summary = "List user accounts (platform admin only)")
    @Transactional(readOnly = true)
    public ApiResponse<List<AuthDtos.AuthUserView>> listUsers() {
        List<AuthDtos.AuthUserView> users = userRepository.findAll().stream()
                .map(AuthService::toUserView)
                .toList();
        return ApiResponse.ok(users);
    }

    @PatchMapping("/users/{id}/status")
    @PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN') and hasAuthority('ADMIN_USER_UPDATE')")
    @Operation(summary = "Update user account status and revoke sessions if disabled/suspended")
    @Transactional
    public ApiResponse<AuthDtos.AuthUserView> updateStatus(
            @PathVariable UUID id,
            @Valid @RequestBody UpdateStatusRequest req,
            @AuthenticationPrincipal HeroinePrincipal principal
    ) {
        if (!principal.roles().contains("ADMIN") && !principal.roles().contains("SUPER_ADMIN")) {
            throw new AccessDeniedException("Platform administrator role required");
        }
        String nextStatus = req.status().trim().toUpperCase();
        if (!ALLOWED_STATUSES.contains(nextStatus)) {
            throw new BadRequestException("Unsupported status: " + nextStatus);
        }
        if (id.equals(principal.userId()) && !"ACTIVE".equals(nextStatus)) {
            throw new BadRequestException("Administrators cannot disable or suspend their own account");
        }
        User user = userRepository.findWithRolesById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        user.setStatus(nextStatus);
        userRepository.save(user);

        if ("DISABLED".equals(nextStatus) || "SUSPENDED".equals(nextStatus)) {
            sessionRepository.revokeAllForUser(user.getId(), Instant.now());
        }
        auditService.log(principal.userId(), "ADMIN_USER_STATUS_UPDATED", "USER", user.getId().toString(),
                "Status changed to " + nextStatus);
        return ApiResponse.ok(AuthService.toUserView(user), "User status updated");
    }

    @GetMapping("/audit-logs")
    @PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN') and hasAuthority('ADMIN_AUDIT_READ')")
    @Operation(summary = "List latest 50 audit log entries (platform admin only)")
    public ApiResponse<List<AuditLog>> listAuditLogs() {
        return ApiResponse.ok(auditLogRepository.findTop50ByOrderByCreatedAtDesc());
    }
}
