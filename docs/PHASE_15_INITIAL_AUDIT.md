# HEROINE-EV — PHASE 15 INITIAL AUDIT

**Date:** 2026-12-01  
**Branch:** `main`  
**PostgreSQL Baseline (`HEROINE-EV`, v17.8):** Flyway `V1`–`V3` applied (`roles`, `permissions`, `users`, `user_roles`, `role_permissions`, `audit_logs`, `customers`, `customer_addresses`, `vehicles`, `vehicle_variants`, `vehicle_specifications`).

---

## 1. Existing vs. Missing Implementation

| Area | Existing State | Gap for Phase 15 |
|---|---|---|
| **Backend Security** | `spring-boot-starter-security` not in `pom.xml`; no `SecurityFilterChain` | Add Spring Security 6, `BCryptPasswordEncoder`, session filter, RBAC (`@PreAuthorize`) |
| **Identity Entities** | `User` (`email`, `phone`, `passwordHash`, `status`, `emailVerified`, `roles`) & `Role` (`CUSTOMER`, `DEALER_ADMIN`, `ADMIN`) | Add `firstName`, `lastName`, `normalizedEmail`, `failedLoginAttempts`, `lockedUntil`, `lastLoginAt`, `passwordChangedAt`, `Permission` entity, `Role` permissions |
| **Auth Tokens / Sessions** | None | Add `auth_sessions`, `verification_tokens`, `password_reset_tokens` (SHA-256 hashed tokens, expiration, single-use/revocation) |
| **Frontend Auth UI** | `/account/login` only (prototype OTP check redirecting to `/account`); `DashboardShell` has no real auth check or logout | Real `/account/login`, `/account/register`, `/account/verify-email`, `/account/forgot-password`, `/account/reset-password`, real `/account/settings` (profile, password change, active sessions, logout/logout-all), `AuthGuard` |
| **Frontend API Client** | `src/lib/api/client.ts` (`apiRequest`) | Add `credentials: 'include'` + `X-Requested-With` header + `src/lib/api/endpoints/auth.ts` & `account.ts` |
