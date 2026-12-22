# HEROINE-EV — Phase 52.0 Authentication & Security

**Date:** 21 December 2026

## 1. Current Architecture

1. **Primary Session Authentication (Spring Boot):**
   - `SecurityConfig.java` uses stateless session policy backed by `SessionAuthFilter` (HttpOnly server-managed cookie) and `CsrfHeaderFilter`.
   - Password hashing uses `BCryptPasswordEncoder(12)`.
   - `/api/v1/admin/**` requires `hasAnyRole("ADMIN", "DEALER_ADMIN")`.
   - Customer account endpoints enforce `@PreAuthorize("hasAuthority('CUSTOMER_PROFILE_READ')")`.
   - Unauthenticated requests return `401 UNAUTHORIZED`; insufficient permissions return `403 FORBIDDEN`.

2. **Email OTP Verification (`src/lib/email/otp-service.ts`):**
   - Generates cryptographically secure 6-digit OTPs via `crypto.randomInt(100000, 1000000)`.
   - Stores HMAC-SHA256 salted hashes (`OTP_HASH_SECRET` required ≥32 chars in production).
   - Timing-safe verification (`timingSafeEqual`), 10-minute TTL, 5 max attempts, 60-second resend cooldown, and 10 requests / 15 min IP rate limiting.
   - Single-use durable OTP verification grants (`consumeOtpVerificationToken`) enforced atomically inside PostgreSQL transactions when configured.
   - No hardcoded OTPs, no OTP values returned in API responses, no OTP values logged.

3. **SMS OTP:**
   - Explicitly blocked pending owner DLT & SMS provider approval (`UnifiedOtpPanel.tsx` rejects phone-number OTP requests honestly and directs users to Email OTP or password login).

## 2. Phase 52.0 Hardening Applied

- Added live 60-second resend cooldown timer in `UnifiedOtpPanel.tsx` tied to server `429 retryAfterSec`.
- Added truthful unconfigured-email messaging ("no email was delivered") when `emailConfigured === false`.
- Removed non-Odisha dealer email entries from `AUTHORIZED_DEALER_EMAILS` in `src/lib/email/email-config.ts`.

## 3. Remaining Security & Architecture Gaps

- **Split Auth Flow:** `/api/auth/otp/verify` issues a single-use `verificationToken` grant for protected actions (test rides/reservations), NOT a Spring Boot HttpOnly session cookie. Full passwordless OTP-first session issuance requires a dedicated backend endpoint sharing the `AuthSession` table.
- **Live Email Delivery:** Resend API credentials (`RESEND_API_KEY`, `RESEND_FROM_EMAIL`, `RESEND_WEBHOOK_SECRET`) are not present in this local workspace.
