# HEROINE-EV — Phase 18: Webhook Round-Trip Report

- **Signed Webhook Fixture Tests (`/api/webhooks/resend`):** **FIXTURE VERIFIED** (`tests/resend_email.test.mjs` `#18–21`: Svix HMAC-SHA256 `v1` signature accepted, invalid rejected, `300s` replay protection, duplicate `svix-id` ignored).
- **Real Local PostgreSQL `resend_webhook_events` Persistence:** **VERIFIED** (`REAL_LOCAL_PG_INTEGRATION=ALL_PASSED`: `ON CONFLICT (svix_id) DO NOTHING` + `DELIVERED` status update on `PostgreSQL 17.8` `HEROINE-EV`).
- **Live Provider-to-App HTTPS Webhook Round-Trip:** **BLOCKED** — Awaits `RESEND_WEBHOOK_SECRET` in `.env.local` and authorized HTTPS callback endpoint.
