# HEROINE-EV — Phase 25: Authentication Integration

- **Status:** **IMPLEMENTED & VERIFIED** (Mocked Resend transport; live email/SMS delivery blocked on owner credentials)
- **Purpose Binding (`src/lib/email/otp-service.ts`):** `issueEmailOtp` and `verifyEmailOtp` scope challenges by `${normalizedEmail}::${normalizedPurpose}`. A `LOGIN` OTP cannot verify `RESERVATION` (`tests/phase25_customer_journey.test.mjs` PASS).
- **Signed Verification Token:** `/api/auth/otp/verify` issues an HMAC-SHA256 `verificationToken` bound to `email + purpose + exp` (`15m` TTL).
- **UI Fix (`src/components/auth/UnifiedOtpPanel.tsx`):** Fixed `otp` -> `otpCode` and `configured` -> `emailConfigured` payload/response alignment; preserves EN/ଓଡ଼ିଆ switcher and 30-district selector.
