# HEROINE-EV — PHASE 15 AUTHENTICATION ARCHITECTURE

**Date:** 2026-12-01

- **Password Hashing:** `BCryptPasswordEncoder` (strength `12`), password length `8–72` bytes (preventing BCrypt 72-byte truncation & DoS), common-password blocklist check.
- **Registration:** Public signup assigns **only** `ROLE_CUSTOMER`, normalizes email (`trim().toLowerCase(Locale.ROOT)`), creates `users` + `customers` transactionally, and issues a single-use SHA-256-hashed email verification token (`24h` TTL).
- **Email Verification:** `POST /api/v1/auth/verify-email` validates token hash, marks `email_verified = true`, transitions `PENDING_VERIFICATION` → `ACTIVE`, marks token `used_at`, and logs `AuditLog`.
- **Login & Lockout:** Generic `"Invalid email or password"` error on unknown email, wrong password, or unverified/disabled/locked account (no user enumeration). Tracks `failed_login_attempts` (locks for `15 min` after `5` consecutive failures).
- **Password Recovery:** Generic `"If an account matches the submitted information, recovery instructions will be sent."` response; `30 min` single-use SHA-256-hashed reset token; resets password and **revokes all active sessions**.
- **Rate Limiting:** In-memory sliding-window `RateLimiterService` (keyed by IP + endpoint group) on `/register`, `/login`, `/resend-verification`, `/forgot-password`, `/reset-password` (returning `429 RATE_LIMITED`).
- **Email Provider Abstraction:** `EmailService` interface with `DevEmailService` (development-only in-memory/sanitized outbox — never logs plaintext tokens in `prod` and never exposes tokens in `prod` HTTP responses).
