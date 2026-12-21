# HEROINE-EV — Final Authentication Security Audit

**Date:** 22 December 2026

- **Password Auth:** `BCryptPasswordEncoder(12)`, HttpOnly `HEROINE_SESSION` cookie, `CsrfHeaderFilter`, `RateLimiterService` (confirmed `429 RATE_LIMITED`), `AuthSecurityIntegrationTest` & `SecurityVerificationTest` (standalone `exit 0`).
- **Unified OTP-to-`AuthSession` Bridge:** `POST /api/v1/auth/otp/request` (enumeration-safe, 5/min/IP) and `POST /api/v1/auth/otp/verify` (10/min/IP) reuse `VerificationToken` with email-scoped SHA-256 hash (`OTP_LOGIN:<email>:<otp>`), 10-min TTL, atomic single-use `markUsedIfValid`, zero raw OTP storage in `notification_events` or logs. Verified via `Phase523OtpSessionBridgeTest` (`exit 0`).
- **Role Separation:** Customer OTP session denied `/api/v1/admin/users` (`403 Forbidden`). Logout immediately revokes session (`401 Unauthorized` on `/auth/me`).
- **Remaining Blocker:** Direct SMTP/Resend dispatch of raw OTP code from Spring Boot `EmailService` requires live credentials (`.env` absent). SMS/DLT OTP fails closed pending owner approval.
