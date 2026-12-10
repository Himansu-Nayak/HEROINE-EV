# HEROINE-EV — Phase 26: Distributed Reliability & Recovery

- **Restart & Multi-Instance Safety:** All critical workflow state (OTP grants, idempotency records, reservation holds, test-ride slots, service tickets, audit history, and notification outbox) is persisted in PostgreSQL 17.
- **Worker Crash / Abandoned Processing Recovery:**
  - `acquireIdempotencyLock` reclaims `PROCESSING` locks whose `updated_at` exceeds the 30s lease.
  - `processNotificationOutboxBatch` uses `SELECT ... FOR UPDATE SKIP LOCKED` across concurrent workers and reclaims `PROCESSING` rows whose `claimed_at` exceeds the 60s lease.
- **No Unnecessary Infrastructure:** PostgreSQL 17 provides ACID transactions, row locks, unique constraints, and `SKIP LOCKED` without adding Redis.
