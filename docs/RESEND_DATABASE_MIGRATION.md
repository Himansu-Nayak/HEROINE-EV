# HEROINE-EV — Phase 14: Resend Database Migration Report (`V10`)

**Migration File:** `backend/src/main/resources/db/migration/V10__resend_persistence_hardening.sql`
**Validation:** Passed Flyway `V1`–`V10` in `mvn test` (`24/24` tests).

## Tables & Constraints Added
1. `email_otp_challenges`: `id` (UUID PK), `email_hash` (`UNIQUE`), `otp_hash`, `salt_hex`, `attempts`, `max_attempts`, `last_sent_at`, `expires_at`, `consumed_at`, `created_at` + `idx_email_otp_expires`.
2. `rate_limit_buckets`: `bucket_key` (PK), `window_start`, `request_count`, `updated_at`.
3. `email_idempotency_records`: `id` (PK), `request_id`, `template_id`, `recipient_masked`, `status` (`CHECK` constraint for `QUEUED|SENT|DELIVERED|BOUNCED|COMPLAINED|FAILED`), `provider_message_id`, `idempotency_key` (`UNIQUE`), `error_code`, `created_at`, `updated_at` + indexes `idx_email_idem_provider_msg`, `idx_email_idem_status_created`.
4. `resend_webhook_events`: `svix_id` (PK), `event_type`, `provider_message_id`, `processed_at` + `idx_resend_wh_provider_msg`.

## Safety & Production Status
- Purely additive (`CREATE TABLE`, `CREATE INDEX`); zero destructive `DROP`/`TRUNCATE`/`DELETE`.
- **Not yet applied to production `heroine_ev_db`** (frozen pending owner authorization).
