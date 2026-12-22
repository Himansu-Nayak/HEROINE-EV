# HEROINE-EV — Phase 26: Failure Recovery QA

Verified via `tests/phase26_transaction_integrity.test.mjs` and `tests/phase26_postgres_integration.test.mjs`:
1. Simulated server restart (clearing in-memory OTP/idempotency maps) against PostgreSQL 17: consumed OTP grants remain rejected; completed idempotency keys replay cleanly.
2. Provider failure on outbox attempt 1 transitions to `RETRY_PENDING` with backoff; exhausting `max_attempts` transitions to `FAILED_FINAL`.
3. Abandoned `PROCESSING` outbox row (simulated worker crash) is reclaimed and delivered after `leaseMs` expires.
4. `FAILED_RETRYABLE` idempotency record allows clean retry with the same `Idempotency-Key`.
5. Expired `HELD` reservation releases `active_lock_key` via `expireOverdueReservationHolds`, allowing a new hold while blocking illegal post-expiry transitions.
