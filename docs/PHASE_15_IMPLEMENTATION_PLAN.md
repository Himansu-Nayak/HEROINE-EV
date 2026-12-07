# HEROINE-EV — PHASE 15 IMPLEMENTATION PLAN

**Date:** 2026-12-01

## Incremental Subsystems
1. **Database (Flyway `V4` & `V5`):** Extend `users` with identity/security columns, seed `permissions` + `role_permissions` (`ROLE_CUSTOMER`, `ROLE_ADMIN`, `ROLE_DEALER`, `ROLE_SERVICE`, `ROLE_SUPPORT`), add `auth_sessions`, `verification_tokens`, `password_reset_tokens`.
2. **Backend Security & Identity (`backend/`):** Add `spring-boot-starter-security`, `SecurityConfig`, `SessionAuthFilter`, `RateLimiterService`, `PasswordPolicyValidator`, `EmailService`, `AuthService`, `AuthController` (`/api/v1/auth/*`), `AccountController` (`/api/v1/account/*`), `AdminController` (`/api/v1/admin/*`).
3. **Frontend Auth & Account (`src/`):** Update `src/lib/api/client.ts` (`credentials: 'include'`), add `endpoints/auth.ts` & `endpoints/account.ts`, build Stitch-aligned `/account/register`, `/account/verify-email`, `/account/forgot-password`, `/account/reset-password`, update `/account/login`, `/account/settings` (profile, password change, active sessions, logout-all), and add `AuthGuard` in `DashboardShell.tsx`.
4. **Testing & Verification:** Backend unit tests + H2 integration tests + isolated PostgreSQL `HEROINE-EV_TEST` verification + frontend unit/build/E2E/CDP responsive QA.
