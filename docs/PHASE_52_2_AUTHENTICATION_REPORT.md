# HEROINE-EV — Phase 52.2 Authentication Report

**Date:** 22 December 2026
**Branch:** `feat/phase49-odisha-wide-brand-transformation`

## Classification Summary

| Item | Status | Notes |
| --- | --- | --- |
| Spring Boot password login + HttpOnly `HEROINE_SESSION` cookie | **VERIFIED** | `AuthSecurityIntegrationTest` and standalone `SecurityVerificationTest` passed (`exit 0`). |
| Session logout, revocation, and account-status auto-revocation | **VERIFIED** | `AdminController.updateStatus` calls `sessionRepository.revokeAllForUser` on `SUSPENDED`/`DISABLED`. |
| CSRF header & origin protection | **VERIFIED** | Verified in `SecurityVerificationTest` standalone (`exit 0`). |
| Login IP rate limiting | **VERIFIED** | Confirmed HTTP `429 RATE_LIMITED` enforced under repeated `127.0.0.1` logins. |
| Admin role separation (`ADMIN`/`DEALER_ADMIN`/`SUPER_ADMIN`) | **VERIFIED** | Server-side `SecurityConfig` + `@PreAuthorize` authorities enforced. |
| Email OTP challenge generation, HMAC hashing, expiry, cooldown, single-use grant | **PARTIALLY VERIFIED** | Mocked unit tests pass (`resend_email.test.mjs`, `phase24_odisha_otp.test.mjs`); no live Resend credentials locally. |
| Unified OTP verification → Spring Boot `AuthSession` cookie | **NOT IMPLEMENTED** | `/api/auth/otp/verify` issues a single-use grant token for booking/verification flows rather than a backend session cookie. |
| Live Resend email delivery | **BLOCKED** | `.env` / `RESEND_API_KEY` not configured in this workspace. |
| SMS / DLT OTP | **BLOCKED** | Pending owner DLT template & SMS provider approval. |
