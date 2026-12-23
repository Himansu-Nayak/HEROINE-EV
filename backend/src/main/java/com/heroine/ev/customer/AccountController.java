package com.heroine.ev.customer;

import com.heroine.ev.common.response.ApiResponse;
import com.heroine.ev.common.security.HeroinePrincipal;
import com.heroine.ev.erp.DemoWorkspaceService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/account")
@Tag(name = "Customer Account", description = "Authenticated self-service profile and security endpoints")
public class AccountController {

    private final AccountService accountService;
    private final DemoWorkspaceService demoWorkspaceService;

    public AccountController(AccountService accountService, DemoWorkspaceService demoWorkspaceService) {
        this.accountService = accountService;
        this.demoWorkspaceService = demoWorkspaceService;
    }

    @GetMapping("/profile")
    @PreAuthorize("hasAuthority('CUSTOMER_PROFILE_READ')")
    @Operation(summary = "Get current customer profile")
    public ApiResponse<AccountDtos.ProfileView> getProfile(@AuthenticationPrincipal HeroinePrincipal principal) {
        if (demoWorkspaceService.isDemo(principal)) {
            return ApiResponse.ok(demoWorkspaceService.demoCustomerProfile(principal), DemoWorkspaceService.DEMO_BANNER);
        }
        return ApiResponse.ok(accountService.getProfile(principal));
    }

    @PutMapping("/profile")
    @PreAuthorize("hasAuthority('CUSTOMER_PROFILE_UPDATE')")
    @Operation(summary = "Update current customer profile")
    public ApiResponse<AccountDtos.ProfileView> updateProfile(
            @AuthenticationPrincipal HeroinePrincipal principal,
            @Valid @RequestBody AccountDtos.UpdateProfileRequest request
    ) {
        return ApiResponse.ok(accountService.updateProfile(principal, request), "Profile updated");
    }

    @PutMapping("/password")
    @PreAuthorize("hasAuthority('USER_UPDATE_SELF')")
    @Operation(summary = "Change password and revoke active sessions")
    public ApiResponse<Void> changePassword(
            @AuthenticationPrincipal HeroinePrincipal principal,
            @Valid @RequestBody AccountDtos.ChangePasswordRequest request
    ) {
        accountService.changePassword(principal, request);
        return ApiResponse.ok(null, "Password changed. Please sign in again.");
    }
}
