# HEROINE-EV — Phase 17: Final Acceptance Checklist

**Branch:** `feat/heroine-resend-email-integration`
**Release Freeze:** **ACTIVE** (No push, no merge, no production deploy, no DNS changes).

| Criterion | Status | Evidence / Blocker |
| --- | --- | --- |
| Secret files ignored by Git & no frontend exposure | **VERIFIED** | `.gitignore`, `.next/static` scan, `resend_email.test.mjs` #22 |
| Actual local PostgreSQL connection & Flyway `V10` | **VERIFIED** | `PostgreSQL 17.8` `HEROINE-EV`, Flyway `1..10:true`, `REAL_LOCAL_PG_INTEGRATION=ALL_PASSED` |
| OTP persistence & concurrent row-lock verification | **VERIFIED** | Real local PG `FOR UPDATE` test + `resend_email.test.mjs` #12–17, #23–24 |
| Webhook signature & real PG deduplication | **VERIFIED** | `resend_email.test.mjs` #18–21 + real PG `resend_webhook_events` |
| TypeScript, ESLint, Next.js build (`74` routes) | **VERIFIED** | `0` errors |
| Backend Maven (`24/24`), Node (`20/20`), E2E (`53/53`) | **VERIFIED** | All suites passing |
| Old exposed credentials confirmed revoked | **OWNER ACTION REQUIRED** | Confirm revocation in Resend Dashboard |
| Replacement dev key configured in `.env.local` | **BLOCKED** | `.env.local` absent (`RESEND_API_KEY=False`) |
| Sender domain (`heroineev.com`) verified in Resend | **OWNER ACTION REQUIRED** | Confirm DKIM/SPF verified in Resend Dashboard |
| Simulated Resend canary & live inbox delivery | **BLOCKED** | Awaits `.env.local` replacement `RESEND_API_KEY` |
| Live provider-to-app HTTPS webhook round-trip | **BLOCKED** | Awaits `RESEND_WEBHOOK_SECRET` & public callback |
