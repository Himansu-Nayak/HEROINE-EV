# HEROINE-EV — Phase 27: Security Regression Audit

- **SQL Injection:** All PostgreSQL queries in `otp-service.ts`, `idempotency.ts`, `durable-workflows.ts`, `outbox-service.ts`, `email-store.ts`, and `payment/route.ts` use parameterized `$1..$n` bindings; zero string interpolation of user input into SQL.
- **Secret & PII Hygiene:** `OTP_HASH_SECRET`, `DATABASE_URL`, `RESEND_API_KEY`, and webhook secrets are server-only (never `NEXT_PUBLIC_*`). Emails are masked via `maskEmail()` in logs and audit tables; plaintext OTPs are never logged or stored.
- **Access Control:**
  - `reservations/route.ts` and `test-rides/route.ts` now enforce `verificationToken` (`401`) when `NODE_ENV === 'production' && NEXT_PUBLIC_PROTOTYPE_MODE === 'false'`.
  - `admin/email-health/route.ts` and `admin/outbox/process/route.ts` verify backend `/auth/me` session roles.
- **Residual Risks:** Prototype mode (`NEXT_PUBLIC_PROTOTYPE_MODE !== 'false'`) intentionally permits unauthenticated test submissions for `e2e_routes.mjs` local QA and must remain `false` in production.
