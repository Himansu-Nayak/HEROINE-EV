# HEROINE-EV — Phase 27: OTP Security Audit

- **Files Audited:** `src/lib/email/otp-service.ts`, `src/app/api/auth/otp/verify/route.ts`, `src/app/api/reservations/route.ts`, `src/app/api/test-rides/route.ts`.
- **Findings & Fixes:**
  1. **HIGH (Fixed in Phase 27):** `POST /api/reservations` and `POST /api/test-rides` previously treated `verificationToken` as optional (`if (verificationToken)`). Updated both routes to **require** `verificationToken` (`401` if absent) when `NODE_ENV === 'production' && NEXT_PUBLIC_PROTOTYPE_MODE === 'false'`, while keeping prototype mode compatible with `e2e_routes.mjs`.
  2. **MEDIUM (Fixed in Phase 27):** `auth/otp/verify/route.ts` previously caught all errors as `400 Malformed request body`. Updated to return `400` only for `SyntaxError` and `500` (redacted) for configuration/DB failures.
  3. **VERIFIED:** `getOtpSecret()` fails closed in production if `OTP_HASH_SECRET` is missing or `< 32` chars; `consumeOtpVerificationToken()` atomically sets `consumed_at` in PostgreSQL (`UPDATE ... WHERE consumed_at IS NULL`) and rejects concurrent replays, restarts, wrong purpose, wrong email, and expired grants.
