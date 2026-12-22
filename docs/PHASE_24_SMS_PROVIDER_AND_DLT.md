# HEROINE-EV — Phase 24: SMS Provider & TRAI DLT Readiness

- **Status:** **OWNER ACTION REQUIRED** / **BLOCKED**
- **Adapter (`src/lib/auth/sms-otp-adapter.ts`):** Separate from Resend; implements `+91` E.164 normalization (`normalizeIndianMobileToE164`), DLT message template builder (`buildDltOtpSmsBody` including `Kampa Infra and Renewable Energy Developer Private Limited`), and fail-closed `SMS_PROVIDER_NOT_CONFIGURED` guard.
- **Owner Action Required:** Select an Indian SMS provider, complete TRAI DLT Principal Entity + Header + Template registration (`trai.gov.in/advice-to-senders`), and configure `SMS_PROVIDER`, `SMS_API_KEY`, `SMS_DLT_ENTITY_ID`, `SMS_DLT_HEADER_ID`, `SMS_DLT_OTP_TEMPLATE_ID`.
