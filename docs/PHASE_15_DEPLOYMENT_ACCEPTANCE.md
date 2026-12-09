# HEROINE-EV — Phase 15: Deployment Acceptance & Handover

**Branch:** `feat/heroine-resend-email-integration`
**Deployment Status:** **NOT PUSHED / NOT MERGED / NOT DEPLOYED**
**Production Readiness Verdict:** **NOT YET PRODUCTION-READY FOR LIVE EMAIL/PAYMENTS** (External Blockers Remain).

## 1. Quality Gate Summary
- `cd backend && mvn test`: **PASSED** (`24/24`, Flyway `V1`–`V10`)
- `npm run typecheck`: **PASSED** (`0` errors)
- `npm run lint`: **PASSED** (`0` errors/warnings)
- `npm run build`: **PASSED** (`74` routes)
- `node --test`: **PASSED** (`20/20` across `6` suites)
- `node tests/e2e_routes.mjs`: **PASSED** (`53/53` HTTP `200` + security headers)

## 2. Exact Remaining Owner Actions Before Production Rollout
1. Revoke all 7 prompt-exposed `re_*` Resend keys in Resend Dashboard and generate fresh replacement keys.
2. Verify `heroineev.com` SPF/DKIM domain records in Resend Dashboard.
3. Configure `RESEND_API_KEY`, `RESEND_FROM_EMAIL`, `RESEND_REPLY_TO`, `RESEND_WEBHOOK_SECRET`, `ADMIN_NOTIFICATION_EMAIL`, `OTP_HASH_SECRET`, and `DATABASE_URL` in server env (and `.env.local` for staging/live verification).
4. Execute controlled live email + Svix webhook verification against a dedicated test recipient.
5. Authorize pushing `feat/heroine-resend-email-integration`, running Flyway `V10` on `heroine_ev_db`, and deploying.
