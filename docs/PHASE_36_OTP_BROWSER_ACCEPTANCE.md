# HEROINE-EV — Phase 36: OTP Browser Acceptance

- **Branch Scope Note:** `feat/heroine-pr1-security-functional-remediation` is branched from PR #1 (`e6c7385`), which uses Spring Boot token-based email verification & password reset (`V5`). The Phase 24–27 Next.js `UnifiedOtpPanel` + `otp_verification_grants` (`V10`/`V13`) live on the stacked `feat/heroine-phase34-recovery` / PR #2 chain.
- **Verified Token/OTP Security:**
  - PR #1 token verification (`verify-email?token=...`, `reset-password?token=...`): verified in Playwright Chromium + `Phase36SecurityRegressionTest`.
  - Phase 26–34 OTP challenges & single-use `jti` grants: verified on `feat/heroine-phase34-recovery` against PostgreSQL 17 (`HEROINE-EV_TEST`).
- **Blocked:** Live SMS OTP & live Resend inbox OTP remain **BLOCKED** pending owner DLT and Resend credentials.
