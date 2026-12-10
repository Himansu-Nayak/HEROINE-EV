# HEROINE-EV — Phase 15: Database Readiness Report

- **Schema (`V10__resend_persistence_hardening.sql`):** `email_otp_challenges`, `rate_limit_buckets`, `email_idempotency_records`, `resend_webhook_events` validated via Flyway `V1`–`V10` (`mvn test` `24/24`).
- **Next.js PostgreSQL Pool (`src/lib/email/pg-pool.ts`):** Supports `DATABASE_URL` or `DB_HOST/PORT/NAME/USERNAME/PASSWORD` + `DB_SSL=true` / `PGSSLMODE=require`.
- **No Silent In-Memory Fallback in Production:** `assertDurablePersistenceReady()` throws `EmailConfigError` when `NODE_ENV=production` and `NEXT_PUBLIC_PROTOTYPE_MODE=false` without PostgreSQL (`test #24` PASS).
- **Concurrency & Deduplication:** OTP verification uses `SELECT ... FOR UPDATE` (`test #23` PASS); webhooks use `ON CONFLICT (svix_id) DO NOTHING`; email sends use `ON CONFLICT (idempotency_key) DO NOTHING`.
- **Production DB Migration Status:** `V10` is **not yet applied** to production `heroine_ev_db` (frozen pending owner approval).
