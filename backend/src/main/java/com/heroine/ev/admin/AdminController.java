package com.heroine.ev.admin;

import com.heroine.ev.common.audit.AuditLog;
import com.heroine.ev.common.audit.AuditLogRepository;
import com.heroine.ev.common.response.ApiResponse;
import com.heroine.ev.common.security.HeroinePrincipal;
import com.heroine.ev.erp.DemoWorkspaceService;
import com.heroine.ev.identity.AuthDtos;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/admin")
@Tag(name = "Admin Identity", description = "RBAC-protected administrative user & audit endpoints")
public class AdminController {

    public record UpdateStatusRequest(@NotBlank String status) {}

    private final AdminUserManagementService userManagementService;
    private final AuditLogRepository auditLogRepository;
    private final DemoWorkspaceService demoWorkspaceService;

    public AdminController(
            AdminUserManagementService userManagementService,
            AuditLogRepository auditLogRepository,
            DemoWorkspaceService demoWorkspaceService
    ) {
        this.userManagementService = userManagementService;
        this.auditLogRepository = auditLogRepository;
        this.demoWorkspaceService = demoWorkspaceService;
    }

    @GetMapping("/users")
    @PreAuthorize("hasAnyRole('OWNER','ADMIN','SUPER_ADMIN') and hasAuthority('ADMIN_USER_READ')")
    @Operation(summary = "List user accounts with optional search, role, and status filters")
    public ApiResponse<List<AuthDtos.AuthUserView>> listUsers(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String role,
            @RequestParam(required = false) String status,
            @AuthenticationPrincipal HeroinePrincipal principal
    ) {
        return ApiResponse.ok(userManagementService.listUsers(q, role, status, principal));
    }

    @GetMapping("/roles")
    @PreAuthorize("hasAnyRole('OWNER','ADMIN','SUPER_ADMIN') and hasAuthority('ADMIN_USER_READ')")
    @Operation(summary = "List available platform roles")
    public ApiResponse<List<AdminUserManagementService.RoleView>> listRoles() {
        return ApiResponse.ok(userManagementService.listRoles());
    }

    @PostMapping("/users/invitations")
    @PreAuthorize("hasAnyRole('OWNER','ADMIN','SUPER_ADMIN') and hasAuthority('ADMIN_USER_UPDATE')")
    @Operation(summary = "Invite a new operational or administrative user via single-use Resend email link")
    public ResponseEntity<ApiResponse<AuthDtos.AuthUserView>> inviteUser(
            @Valid @RequestBody AdminUserManagementService.InviteUserRequest req,
            @AuthenticationPrincipal HeroinePrincipal principal
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(userManagementService.inviteUser(req, principal), "Invitation sent"));
    }

    @PatchMapping("/users/{id}/roles")
    @PreAuthorize("hasAnyRole('OWNER','ADMIN','SUPER_ADMIN') and hasAuthority('ADMIN_USER_UPDATE')")
    @Operation(summary = "Update user roles with OWNER privilege protection")
    public ApiResponse<AuthDtos.AuthUserView> updateRoles(
            @PathVariable UUID id,
            @Valid @RequestBody AdminUserManagementService.UpdateUserRolesRequest req,
            @AuthenticationPrincipal HeroinePrincipal principal
    ) {
        return ApiResponse.ok(userManagementService.updateRoles(id, req, principal), "User roles updated");
    }

    @PostMapping("/users/{id}/resend-invitation")
    @PreAuthorize("hasAnyRole('OWNER','ADMIN','SUPER_ADMIN') and hasAuthority('ADMIN_USER_UPDATE')")
    @Operation(summary = "Resend single-use invitation email to an INVITED user")
    public ApiResponse<Void> resendInvitation(
            @PathVariable UUID id,
            @AuthenticationPrincipal HeroinePrincipal principal
    ) {
        userManagementService.resendInvitation(id, principal);
        return ApiResponse.ok(null, "Invitation resent");
    }

    @PostMapping("/users/{id}/revoke-sessions")
    @PreAuthorize("hasAnyRole('OWNER','ADMIN','SUPER_ADMIN') and hasAuthority('ADMIN_USER_UPDATE')")
    @Operation(summary = "Revoke all active sessions for a user")
    public ApiResponse<Void> revokeSessions(
            @PathVariable UUID id,
            @AuthenticationPrincipal HeroinePrincipal principal
    ) {
        userManagementService.revokeSessions(id, principal);
        return ApiResponse.ok(null, "Sessions revoked");
    }

    @PatchMapping("/users/{id}/status")
    @PreAuthorize("hasAnyRole('OWNER','ADMIN','SUPER_ADMIN') and hasAuthority('ADMIN_USER_UPDATE')")
    @Operation(summary = "Update user account status and revoke sessions if disabled/suspended")
    public ApiResponse<AuthDtos.AuthUserView> updateStatus(
            @PathVariable UUID id,
            @Valid @RequestBody UpdateStatusRequest req,
            @AuthenticationPrincipal HeroinePrincipal principal
    ) {
        return ApiResponse.ok(userManagementService.updateStatus(id, req.status(), principal), "User status updated");
    }

    @GetMapping("/users/{id}/audit")
    @PreAuthorize("hasAnyRole('OWNER','ADMIN','SUPER_ADMIN') and hasAuthority('ADMIN_AUDIT_READ')")
    @Operation(summary = "List audit history for a specific user")
    public ApiResponse<List<AuditLog>> userAudit(
            @PathVariable UUID id,
            @AuthenticationPrincipal HeroinePrincipal principal
    ) {
        return ApiResponse.ok(userManagementService.userAuditHistory(id, principal));
    }

    @GetMapping("/audit-logs")
    @PreAuthorize("hasAnyRole('OWNER','ADMIN','SUPER_ADMIN') and hasAuthority('ADMIN_AUDIT_READ')")
    @Operation(summary = "List latest 50 audit log entries (platform admin only)")
    public ApiResponse<List<AuditLog>> listAuditLogs(@AuthenticationPrincipal HeroinePrincipal principal) {
        if (demoWorkspaceService.isDemo(principal)) {
            return ApiResponse.ok(List.of(), DemoWorkspaceService.DEMO_BANNER);
        }
        return ApiResponse.ok(auditLogRepository.findTop50ByOrderByCreatedAtDesc());
    }
}
