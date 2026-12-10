# HEROINE-EV — Phase 24: OTP Architecture

- **Status:** **VERIFIED** (Email OTP core) / **BLOCKED** (Live Resend & SMS delivery pending owner credentials)
- **Engine (`src/lib/email/otp-service.ts`):** 6-digit CSPRNG, HMAC-SHA256, 10m TTL, 5 max attempts, 60s resend cooldown, PostgreSQL `V10` row locking, and IP rate limiting.
- **Unified UI (`src/components/auth/UnifiedOtpPanel.tsx`):** Integrated on `/account/login` with EN/OR toggle and 30-district selector.
- **Emergency Roadside:** `/ownership/roadside` remains non-blocked by OTP.
