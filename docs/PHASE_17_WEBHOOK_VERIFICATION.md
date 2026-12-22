# HEROINE-EV — Phase 17: Webhook Verification Report

- **Svix Signature, Replay & Idempotency Fixture Tests (`/api/webhooks/resend`):** **VERIFIED** (`tests/resend_email.test.mjs` `#18–21` PASS).
- **Real Local PostgreSQL `resend_webhook_events` Persistence:** **VERIFIED** (`REAL_LOCAL_PG_INTEGRATION=ALL_PASSED`).
- **Live Resend-to-Application HTTPS Webhook Round-Trip:** **BLOCKED** — Requires live `RESEND_WEBHOOK_SECRET` and public HTTPS endpoint registration.
