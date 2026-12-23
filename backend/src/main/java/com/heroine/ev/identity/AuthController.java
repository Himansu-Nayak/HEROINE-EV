package com.heroine.ev.identity;

import com.heroine.ev.common.response.ApiResponse;
import com.heroine.ev.common.security.HeroinePrincipal;
import com.heroine.ev.common.security.SessionAuthFilter;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Duration;
import java.util.List;

@RestController
@RequestMapping("/api/v1/auth")
@Tag(name = "Authentication", description = "Registration, email verification, session login, and password recovery")
public class AuthController {

    private final AuthService authService;
    private final boolean secureCookie;
    private final boolean trustForwardedHeaders;

    public AuthController(
            AuthService authService,
            @Value("${app.security.cookie-secure:false}") boolean secureCookie,
            @Value("${app.security.trust-forwarded-headers:false}") boolean trustForwardedHeaders
    ) {
        this.authService = authService;
        this.secureCookie = secureCookie;
        this.trustForwardedHeaders = trustForwardedHeaders;
    }

    @PostMapping("/register")
    @Operation(summary = "Register a new customer account (assigns CUSTOMER role only)")
    public ResponseEntity<ApiResponse<Void>> register(
            @Valid @RequestBody AuthDtos.RegisterRequest request,
            HttpServletRequest httpReq
    ) {
        authService.register(request, extractClientIp(httpReq));
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(null, "Account created. Check your email to verify your account."));
    }

    @PostMapping("/verify-email")
    @Operation(summary = "Verify customer email using single-use token")
    public ApiResponse<Void> verifyEmail(@Valid @RequestBody AuthDtos.VerifyEmailRequest request) {
        authService.verifyEmail(request.token());
        return ApiResponse.ok(null, "Email verified successfully. You can now sign in.");
    }

    @PostMapping("/resend-verification")
    @Operation(summary = "Resend verification email (throttled)")
    public ApiResponse<Void> resendVerification(
            @Valid @RequestBody AuthDtos.ResendVerificationRequest request,
            HttpServletRequest httpReq
    ) {
        authService.resendVerification(request.email(), extractClientIp(httpReq));
        return ApiResponse.ok(null, "If an unverified account matches this email, verification instructions were sent.");
    }

    @PostMapping("/login")
    @Operation(summary = "Authenticate with email and password; sets HttpOnly HEROINE_SESSION cookie")
    public ApiResponse<AuthDtos.AuthUserView> login(
            @Valid @RequestBody AuthDtos.LoginRequest request,
            HttpServletRequest httpReq,
            HttpServletResponse httpRes
    ) {
        AuthService.LoginResult result = authService.login(
                request,
                httpReq.getHeader("User-Agent"),
                extractClientIp(httpReq)
        );
        ResponseCookie cookie = ResponseCookie.from(SessionAuthFilter.SESSION_COOKIE, result.rawSessionToken())
                .httpOnly(true)
                .secure(secureCookie)
                .path("/")
                .sameSite("Lax")
                .maxAge(Duration.ofDays(7))
                .build();
        httpRes.addHeader(HttpHeaders.SET_COOKIE, cookie.toString());
        return ApiResponse.ok(result.user(), "Signed in successfully");
    }

    @PostMapping("/otp/request")
    @Operation(summary = "Request a single-use Email OTP login challenge for a verified active account")
    public ApiResponse<Void> requestOtpLogin(
            @Valid @RequestBody AuthDtos.OtpLoginRequest request,
            HttpServletRequest httpReq
    ) {
        authService.requestOtpLogin(request.email(), extractClientIp(httpReq));
        return ApiResponse.ok(null, "If a verified active account matches this email, a verification code has been queued.");
    }

    @PostMapping("/otp/verify")
    @Operation(summary = "Verify Email OTP and issue HttpOnly HEROINE_SESSION cookie")
    public ApiResponse<AuthDtos.AuthUserView> verifyOtpLogin(
            @Valid @RequestBody AuthDtos.OtpLoginVerifyRequest request,
            HttpServletRequest httpReq,
            HttpServletResponse httpRes
    ) {
        AuthService.LoginResult result = authService.verifyOtpLogin(
                request,
                httpReq.getHeader("User-Agent"),
                extractClientIp(httpReq)
        );
        ResponseCookie cookie = ResponseCookie.from(SessionAuthFilter.SESSION_COOKIE, result.rawSessionToken())
                .httpOnly(true)
                .secure(secureCookie)
                .path("/")
                .sameSite("Lax")
                .maxAge(Duration.ofDays(7))
                .build();
        httpRes.addHeader(HttpHeaders.SET_COOKIE, cookie.toString());
        return ApiResponse.ok(result.user(), "Signed in successfully via OTP");
    }

    @PostMapping("/logout")
    @Operation(summary = "Revoke current session and clear HEROINE_SESSION cookie")
    public ApiResponse<Void> logout(HttpServletRequest httpReq, HttpServletResponse httpRes) {
        authService.logout(extractSessionCookie(httpReq));
        clearSessionCookie(httpRes);
        return ApiResponse.ok(null, "Signed out");
    }

    @PostMapping("/logout-all")
    @Operation(summary = "Revoke all active sessions for current user")
    public ApiResponse<Void> logoutAll(
            @AuthenticationPrincipal HeroinePrincipal principal,
            HttpServletResponse httpRes
    ) {
        authService.logoutAll(principal.userId());
        clearSessionCookie(httpRes);
        return ApiResponse.ok(null, "All sessions revoked");
    }

    @PostMapping("/forgot-password")
    @Operation(summary = "Request password reset instructions")
    public ApiResponse<Void> forgotPassword(
            @Valid @RequestBody AuthDtos.ForgotPasswordRequest request,
            HttpServletRequest httpReq
    ) {
        authService.forgotPassword(request.email(), extractClientIp(httpReq));
        return ApiResponse.ok(null, "If an account matches the submitted information, recovery instructions will be sent.");
    }

    @PostMapping("/reset-password")
    @Operation(summary = "Reset password using single-use token and revoke active sessions")
    public ApiResponse<Void> resetPassword(
            @Valid @RequestBody AuthDtos.ResetPasswordRequest request,
            HttpServletRequest httpReq
    ) {
        authService.resetPassword(request, extractClientIp(httpReq));
        return ApiResponse.ok(null, "Password updated successfully. Please sign in again.");
    }

    @PostMapping("/accept-invitation")
    @Operation(summary = "Accept a single-use staff/dealer/finance invitation and set initial password")
    public ApiResponse<AuthDtos.AuthUserView> acceptInvitation(
            @Valid @RequestBody AuthDtos.AcceptInvitationRequest request,
            HttpServletRequest httpReq
    ) {
        return ApiResponse.ok(
                authService.acceptInvitation(request, extractClientIp(httpReq)),
                "Account activated. You may now sign in with your password."
        );
    }

    @PostMapping("/bootstrap-owner")
    @Operation(summary = "One-time initial OWNER bootstrap (fails once an OWNER exists)")
    public ApiResponse<AuthDtos.AuthUserView> bootstrapOwner(
            @Valid @RequestBody AuthDtos.BootstrapOwnerRequest request,
            HttpServletRequest httpReq
    ) {
        return ApiResponse.ok(
                authService.bootstrapFirstOwner(request, extractClientIp(httpReq)),
                "Initial OWNER provisioned."
        );
    }

    @GetMapping("/me")
    @Operation(summary = "Get current authenticated user identity")
    public ApiResponse<AuthDtos.AuthUserView> me(@AuthenticationPrincipal HeroinePrincipal principal) {
        return ApiResponse.ok(authService.getCurrentUser(principal));
    }

    @GetMapping("/sessions")
    @Operation(summary = "List active sessions for current user")
    public ApiResponse<List<AuthDtos.SessionView>> sessions(@AuthenticationPrincipal HeroinePrincipal principal) {
        return ApiResponse.ok(authService.listActiveSessions(principal));
    }

    private void clearSessionCookie(HttpServletResponse httpRes) {
        ResponseCookie cleared = ResponseCookie.from(SessionAuthFilter.SESSION_COOKIE, "")
                .httpOnly(true)
                .secure(secureCookie)
                .path("/")
                .sameSite("Lax")
                .maxAge(0)
                .build();
        httpRes.addHeader(HttpHeaders.SET_COOKIE, cleared.toString());
    }

    private String extractSessionCookie(HttpServletRequest req) {
        Cookie[] cookies = req.getCookies();
        if (cookies == null) return null;
        for (Cookie c : cookies) {
            if (SessionAuthFilter.SESSION_COOKIE.equals(c.getName())) return c.getValue();
        }
        return null;
    }

    private String extractClientIp(HttpServletRequest req) {
        if (trustForwardedHeaders) {
            String forwarded = req.getHeader("X-Forwarded-For");
            if (forwarded != null && !forwarded.isBlank()) {
                return forwarded.split(",")[0].trim();
            }
        }
        return req.getRemoteAddr() != null ? req.getRemoteAddr() : "unknown";
    }
}
