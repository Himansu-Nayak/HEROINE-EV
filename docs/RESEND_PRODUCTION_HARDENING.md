# HEROINE-EV — Phase 14: Resend Production Hardening Report

**Branch:** `feat/heroine-resend-email-integration`
**Base Commit Preserved:** `37fc564`

## 1. Durable PostgreSQL Persistence Hardening
- Replaced process-only state with transactional PostgreSQL persistence (`src/lib/email/pg-pool.ts`, `email-store.ts`, `otp-service.ts`) backed by Flyway `V10__resend_persistence_hardening.sql`:
  - **OTP Challenges (`email_otp_challenges`):** `FOR UPDATE` row locking prevents concurrent double-consumption; tracks `attempts`, `max_attempts`, `last_sent_at`, `expires_at`, and `consumed_at` against `email_hash` (SHA-256).
  - **Distributed Rate Limiting (`rate_limit_buckets`):** Transactional `FOR UPDATE` window counter (`10` req / `15` min per IP).
  - **Email Idempotency (`email_idempotency_records`):** `UNIQUE (idempotency_key)` with `ON CONFLICT DO NOTHING` prevents duplicate sends across instances.
  - **Webhook Deduplication (`resend_webhook_events`):** `PRIMARY KEY (svix_id)` with `ON CONFLICT (svix_id) DO NOTHING` inside a transaction updating `email_idempotency_records`.
- When `DATABASE_URL` / `DB_*` is unset (e.g., local unit tests), explicitly reports `persistenceMode: 'in-memory-fallback'`.

## 2. Unresolved External Dependencies (Reported Honestly)
1. **Live Resend Delivery (`BLOCKED — Owner Env Required`):** `.env.local` is absent; no replacement `RESEND_API_KEY` was supplied in local environment, so live Resend API delivery was not executed.
2. **Exposed Key Revocation (`OWNER VERIFICATION REQUIRED`):** The 7 `re_*` keys pasted in prompt history must be revoked by the owner in Resend Dashboard.
3. **Payment Gateway (`NOT INTEGRATED`):** Reservations remain non-payment `HELD` holds; `payment-notifications.ts` enforces `webhookVerified: true` + INR validation.
