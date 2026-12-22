# HEROINE-EV — Phase 16: Webhook & Workflow Verification Report

- **Svix HMAC-SHA256 Signature & Replay Validation (`/api/webhooks/resend`):** **VERIFIED** (`tests/resend_email.test.mjs` `#18–21`: valid `v1` signature accepted, invalid signature rejected, `300s` timestamp tolerance, duplicate `svix-id` ignored idempotently).
- **Live Resend Webhook Round-Trip:** **BLOCKED** — Awaits live `RESEND_WEBHOOK_SECRET` and Resend Dashboard registration.
- **Website API Workflows (`/api/test-rides`, `/api/reservations`, `/api/newsletter`, `/api/support`, `/api/service-bookings`, `/api/warranty-claims`, `/api/roadside`, `/api/careers`):** **PASSED WITH LIMITATIONS** — Zod validation, safe failure handling, and E2E HTTP `200`/`400` checks verified (`e2e_routes.mjs`); live email dispatch awaits replacement Resend credentials.
