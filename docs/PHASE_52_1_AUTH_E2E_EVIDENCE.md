# HEROINE-EV — Phase 52.1 Authentication E2E Evidence

**Date:** 22 December 2026

## 1. Verified Controls (Automated)
- `AuthSecurityIntegrationTest`: **PASSED** (registration, password hashing with BCrypt(12), login session cookie, invalid credentials, logout/invalidation, protected route `401`, admin role separation).
- Rate limiter genuinely active: when 4 Spring Boot test classes shared `127.0.0.1` login calls inside one JVM (`task-185`), `/api/v1/auth/login` enforced `429 RATE_LIMITED`.
- `tests/resend_email.test.mjs` & `tests/phase24_odisha_otp.test.mjs`: **PASSED** (secure `crypto.randomInt` OTP, HMAC-SHA256 salted storage, expiry, attempt limits, single-use grant, cooldown, IP rate limit, XSS escaping, secret-leak scan).
- `UnifiedOtpPanel.tsx`: 60-second resend cooldown timer synced with `429 retryAfterSec`, `autoComplete="one-time-code"`, truthful messaging when email provider is unconfigured.

## 2. Mocked / Local vs Live-Verified
| Capability | Verification Type | Status |
| --- | --- | --- |
| Password login & HttpOnly session cookie | Spring Boot MockMvc (H2) | **1. IMPLEMENTED AND VERIFIED** |
| CSRF & origin enforcement | Spring Boot MockMvc (`SecurityVerificationTest` standalone `exit 0`) | **1. IMPLEMENTED AND VERIFIED** |
| Email OTP challenge & grant verification | Node unit tests (mocked transport) | **2. IMPLEMENTED BUT NOT LIVE-VERIFIED** |
| Live Resend email delivery | Requires `RESEND_API_KEY`, `RESEND_FROM_EMAIL`, `RESEND_WEBHOOK_SECRET` | **4. BLOCKED** |
| SMS / DLT OTP delivery | Requires owner DLT & SMS provider approval | **4. BLOCKED** |
| Passwordless OTP → Spring Boot `AuthSession` cookie | Not yet bridged to backend session table | **3. PARTIALLY IMPLEMENTED** |
