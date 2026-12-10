# HEROINE-EV — Phase 26: Security Regression Audit

- **Checked:** OTP replay, cross-purpose/cross-customer grant misuse, idempotency payload tampering, secret-key fail-closed behavior in production, SQL injection (all PostgreSQL queries use parameterized `$1..$n` placeholders), PII masking in logs and tables, webhook signature verification, and RBAC isolation.
- **Critical/High Findings:** Fixed stateless OTP grant replay (now single-use `jti` in `otp_verification_grants`), fixed fail-open `OTP_HASH_SECRET` fallback in production (`getOtpSecret()` now throws in production if missing or `< 32` chars), and replaced process-local reservation/test-ride/idempotency maps with PostgreSQL persistence.
- **Medium/Low Remaining:** In-memory fallback remains active only when `NODE_ENV !== 'production'` or `NEXT_PUBLIC_PROTOTYPE_MODE !== 'false'` for local prototype/unit tests.
