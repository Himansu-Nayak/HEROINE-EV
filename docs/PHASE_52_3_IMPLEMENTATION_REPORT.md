# HEROINE-EV — Phase 52.3 Implementation Report

**Date:** 22 December 2026
**Branch:** `feat/phase49-odisha-wide-brand-transformation`
**Classification:** **PARTIALLY COMPLETE — BLOCKED ON LIVE CREDENTIALS & OWNER APPROVALS**

## 1. Completed in Phase 52.3

### Unified OTP-to-`AuthSession` Backend Bridge
- Added `OtpLoginRequest` and `OtpLoginVerifyRequest` to `backend/src/main/java/com/heroine/ev/identity/AuthDtos.java`.
- Added `requestOtpLogin()` and `verifyOtpLogin()` to `backend/src/main/java/com/heroine/ev/identity/AuthService.java`:
  - Reuses the existing `VerificationToken` table (no new Flyway migration required).
  - Generates 6-digit OTPs via `java.security.SecureRandom`.
  - Stores email-scoped SHA-256 hash (`OTP_LOGIN:<normalizedEmail>:<otp>`) with 10-minute TTL.
  - Never logs or persists raw OTP codes in `notification_events` or `audit_logs`.
  - Enumeration-safe response on `/api/v1/auth/otp/request`.
  - Atomic single-use consumption via `verificationTokenRepository.markUsedIfValid`.
  - Rate limited (`otp-req:<ip>` 5/min, `otp-verify:<ip>` 10/min).
  - Issues the exact same `AuthSession` row and HttpOnly `HEROINE_SESSION` cookie as password login.
- Added `POST /api/v1/auth/otp/request` and `POST /api/v1/auth/otp/verify` to `AuthController.java` and permitted both in `SecurityConfig.java`.
- Added `requestLoginOtp()` and `verifyLoginOtp()` to `src/lib/api/endpoints/auth.ts`.
- Added `backend/src/test/java/com/heroine/ev/Phase523OtpSessionBridgeTest.java` and verified **PASS (`exit 0`)**.

## 2. Verification Snapshot
- `npm run typecheck`: **exit 0**
- `npm run lint`: **exit 0**
- `Phase523OtpSessionBridgeTest`: **PASSED (`exit 0`)**
- Applied Flyway migrations `V1`–`V13`: unmodified (checksums preserved).
- Untracked Phase 50.3 files & `artifacts/phase-49/`: preserved untouched.
