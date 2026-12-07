# HEROINE-EV — PHASE 15.10 CSRF REPORT

**Date:** 2026-12-01

- **Architecture:** `HttpOnly` + `SameSite=Lax` cookie (`HEROINE_SESSION`) paired with `CsrfHeaderFilter` (`OncePerRequestFilter`) enforcing `X-Requested-With: HEROINE-EV` and `Origin` allowlist validation on all state-changing (`POST`, `PUT`, `PATCH`, `DELETE`) cookie-authenticated or protected endpoints (`/api/v1/account/**`, `/api/v1/admin/**`, `/api/v1/auth/logout`, `/api/v1/auth/logout-all`).
- **Verification (`SecurityVerificationTest.csrfBlocksMissingHeaderAndUntrustedOrigin`):**
  - `PUT /api/v1/account/profile` with valid `HEROINE_SESSION` cookie and missing `X-Requested-With` → **`403 FORBIDDEN` (`CSRF_FAILED`)**.
  - `POST /api/v1/auth/logout` with valid `HEROINE_SESSION` cookie + `X-Requested-With: HEROINE-EV` + untrusted `Origin: https://evil.example.com` → **`403 FORBIDDEN` (`CSRF_FAILED`)**.
  - Authenticated `PUT /api/v1/account/profile` & `POST /api/v1/auth/logout` with `X-Requested-With: HEROINE-EV` → **`200 OK`**.
