# HEROINE-EV — Phase 35: OTP Acceptance

- **Registration & Email Verification:** `AuthService.register` + `verify-email?token=...` verified (`mvn test`, `phase35_pr1_remediation.test.mjs`).
- **Password Recovery:** `forgotPassword` + `reset-password?token=...` + `invalidateAllUnusedForUser` + `revokeAllForUser` verified.
- **Email/SMS Provider OTP:** Next.js `otp-service.ts` + `UnifiedOtpPanel` verified on `feat/heroine-phase34-recovery` (`35d1f2c`) with PostgreSQL 17 and mock Resend transport; live inbox & SMS delivery remain **BLOCKED** pending owner credentials and TRAI DLT approval.
