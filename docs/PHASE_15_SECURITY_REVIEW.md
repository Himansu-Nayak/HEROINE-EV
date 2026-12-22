# HEROINE-EV — PHASE 15 SECURITY REVIEW

**Date:** 2026-12-01

| Control | Implementation | Verification |
|---|---|---|
| **Password Storage** | `BCryptPasswordEncoder(12)`, 8–72 byte policy, common-password rejection | `PasswordPolicyAndTokenUnitTest` PASS |
| **Token Storage** | `SecureRandom` 256-bit tokens; only `SHA-256` hex hashes stored in PostgreSQL | `AuthSecurityIntegrationTest` PASS |
| **Session Cookies** | `HttpOnly`, `SameSite=Lax`, `Path=/`, `Secure` flag configurable for HTTPS | `Set-Cookie` header verified in `MockMvc` |
| **User Enumeration** | Identical `"Invalid email or password"` on bad email/password/status; generic forgot/resend messages | `AuthSecurityIntegrationTest` PASS |
| **Brute-Force & Rate Limiting** | 5-attempt lockout (`15 min`) + sliding-window `RateLimiterService` (`429`) | Lockout verified in `AuthSecurityIntegrationTest` |
| **RBAC & IDOR Prevention** | `SecurityContext` `HeroinePrincipal` derives user ID server-side; `@PreAuthorize` enforces permissions | `401` / `403` / `200` verified in `AuthSecurityIntegrationTest` |
| **Session Invalidation** | Logout, logout-all, password change, password reset, and admin disable revoke sessions | Revoked session `401` verified |
| **Email Provider Limitation** | `DevEmailService` queues tokens in memory for dev/test; **no production SMTP/SES connected yet** | Documented; tokens never logged |
