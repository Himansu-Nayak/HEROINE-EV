# HEROINE-EV — Phase 25: Notification Integration

- **Status:** **TESTED USING MOCKS** (Live Resend & SMS delivery **BLOCKED** by owner credentials/DLT)
- **Email:** Branded HTML + plain-text templates with official Heroine-EV and Kampa Infra logos; `resend_email.test.mjs` (`9/9` pass).
- **SMS (`src/lib/auth/sms-otp-adapter.ts`):** `+91` E.164 normalization and TRAI DLT parameter checks fail closed until owner approves SMS provider and DLT IDs.
- **Roadside Policy:** `/ownership/roadside` remains unblocked by OTP.
