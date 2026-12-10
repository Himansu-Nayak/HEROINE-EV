# HEROINE-EV — Phase 26: OTP Grant Security

- **Root Cause (Phase 25):** `issueOtpVerificationToken` returned a stateless HMAC token (`{ email, purpose, exp }`) without a `jti` or server-side consumption record, allowing replay until expiry.
- **Correction:**
  - Added `jti` (UUID), `iat`, `exp`, and `challengeId` to the signed payload in `src/lib/email/otp-service.ts`.
  - Added `otp_verification_grants` table in `V13__phase26_transaction_integrity.sql`.
  - Added `issueDurableOtpVerificationToken` and atomic `consumeOtpVerificationToken` (`UPDATE ... WHERE jti = $3 AND email_hash = $4 AND purpose = $5 AND consumed_at IS NULL AND expires_at > $1 RETURNING jti`).
  - `getOtpSecret()` fails closed in production (`NODE_ENV === 'production' && NEXT_PUBLIC_PROTOTYPE_MODE === 'false'`) if `OTP_HASH_SECRET` is missing or under 32 characters.
- **Lifetime & Rotation:** Default grant TTL is 15 minutes (`ttlMs = 900_000`). Rotating `OTP_HASH_SECRET` invalidates unconsumed grants signed with the prior key without exposing plaintext OTPs or secrets in the database.
- **Verified:** Concurrent `Promise.all` consumption, replay after restart, wrong purpose, wrong customer, and expiry verified in both unit tests and PostgreSQL 17 (`phase26_postgres_integration.test.mjs`).
