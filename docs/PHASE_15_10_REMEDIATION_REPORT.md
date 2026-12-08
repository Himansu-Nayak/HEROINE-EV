# HEROINE-EV — PHASE 15.10 REMEDIATION REPORT

**Date:** 2026-12-01

1. **F-01 (High — CSRF):** Added `CsrfHeaderFilter.java` + registered in `SecurityConfig.java`; verified `403 CSRF_FAILED` on missing header or untrusted `Origin`.
2. **F-02 (High — Prod Cookie):** Set `app.security.cookie-secure: true` in `application-prod.yml`.
3. **F-03 (High — Prod Email):** Scoped `DevEmailService` to `@Profile({"dev", "test"})` and added `ProdEmailService` fail-safe for `!dev & !test`.
4. **F-04 (Medium — Admin Self-Disable):** Blocked self-disable/suspend in `AdminController.updateStatus`.
5. **F-05 (Medium — Token Race):** Added atomic `markUsedIfValid` queries in `VerificationTokenRepository` & `PasswordResetTokenRepository` + `AuthService`.
6. **F-06 (Medium — Rate Limit Bypass):** Added `app.security.trust-forwarded-headers: false` default in `AuthController.extractClientIp`.
7. **F-07 (Low — Open Redirect):** Tightened `next` validation in `src/app/(dashboard)/account/login/page.tsx`.
