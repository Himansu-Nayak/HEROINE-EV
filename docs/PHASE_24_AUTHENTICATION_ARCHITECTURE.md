# HEROINE-EV — Phase 24: Authentication Architecture

- **Email OTP:** Powered by existing `src/lib/email/otp-service.ts` + Resend (`6`-digit CSPRNG, HMAC-SHA256, `10m` expiry, `5` max attempts, `60s` cooldown, PostgreSQL `V10` row locking, rate limiting).
- **SMS OTP Adapter (`src/lib/auth/sms-otp-adapter.ts`):** Separate Indian DLT-compliant SMS provider boundary (`+91` E.164 normalization, Principal Entity ID, Header ID, Template ID checks). Fails closed (`SMS_PROVIDER_NOT_CONFIGURED`) until owner approves provider & DLT registration.
- **Purpose Binding:** OTP challenges bind `identifier` (email or `+91` E.164 phone), `purpose` (`LOGIN`, `REGISTER`, `RESERVATION`, `TEST_RIDE`, `SERVICE_BOOKING`, `WARRANTY`, `PASSWORD_RECOVERY`, `PROFILE_CHANGE`), and `challengeId`.
- **Emergency Roadside Rule:** `/ownership/roadside` remains immediately accessible without blocking behind an OTP gate.
