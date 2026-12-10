# HEROINE-EV — Phase 17: Real Local PostgreSQL Verification

**Status:** **VERIFIED** (Local Development DB; Production DB Frozen)

- **Target:** `127.0.0.1:5432` · Database `HEROINE-EV` · `PostgreSQL 17.8`
- **Flyway History Applied:** `1:true,2:true,3:true,4:true,5:true,6:true,7:true,8:true,9:true,10:true` (`V10__resend_persistence_hardening.sql` applied cleanly via Spring Boot startup).
- **Real PostgreSQL Integration & Concurrency (`REAL_LOCAL_PG_INTEGRATION=ALL_PASSED`):**
  - `email_otp_challenges`: Inserted hashed OTP (verified zero plaintext OTP in DB), executed concurrent `Promise.all` verification with `FOR UPDATE` row lock (exactly 1 succeeded).
  - `rate_limit_buckets`: Distributed IP window persisted and cleaned up.
  - `email_idempotency_records`: Verified `ON CONFLICT (idempotency_key) DO NOTHING` deduplication.
  - `resend_webhook_events`: Verified `ON CONFLICT (svix_id) DO NOTHING` and `DELIVERED` status transition.
- **Production DB Status:** **OWNER APPROVAL REQUIRED** (production `heroine_ev_db` untouched).
