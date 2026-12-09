# PHASE 37 — LOGIN OTP ARCHITECTURE & BRANCH SCOPE AUDIT

## Architectural Scope Note
- **Current Branch (`feat/heroine-pr1-security-functional-remediation`, based on PR #1):**
  - Uses password + `HttpOnly` session cookie authentication (`AuthController` `/api/v1/auth/login`, `/register`, `/verify-email`, `/forgot-password`, `/reset-password`) backed by SHA-256 hashed single-use email tokens in `verification_tokens` and `password_reset_tokens`.
  - No passwordless OTP login endpoint exists on PR #1 (respecting the non-negotiable rule not to introduce passwordless auth without owner approval).
- **Stacked Phase 26–34 Branches (`feat/heroine-transaction-integrity-reliability`, `feat/heroine-phase34-recovery`):**
  - Implement durable PostgreSQL-backed OTP grants (`otp_verification_grants` in `V13__phase26_transaction_integrity.sql`, `otp-service.ts`, `/api/auth/otp/send`, `/api/auth/otp/verify`, `UnifiedOtpPanel.tsx`).
  - Phase 37 validated `V1`–`V13` combined PostgreSQL 17 schema compatibility (`46` tables created cleanly) for future stacked integration.

## Verdict
**VERIFIED WITHIN BRANCH SCOPE** (PR #1 token-based auth verified end-to-end; stacked OTP schema compatibility `V1`–`V13` verified on PostgreSQL 17).
