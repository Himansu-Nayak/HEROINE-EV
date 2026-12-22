# HEROINE-EV — Phase 26: Concurrency QA

Verified via `tests/phase26_transaction_integrity.test.mjs` and real **PostgreSQL 17** (`tests/phase26_postgres_integration.test.mjs`):
1. Simultaneous `Promise.all` OTP grant consumption -> exactly 1 succeeds, subsequent replay fails.
2. Simultaneous `Promise.all` reservation holds for same customer + config -> `uq_api_res_active_lock` (`23505`) allows exactly 1 row in `api_reservation_holds`, 1 in `workflow_audit_history`, 1 in `notification_outbox`.
3. Concurrent `IN_PROGRESS` idempotency request rejected (`409`); completed request replays cached response; mismatched payload rejected (`CONFLICT_MISMATCH`).
4. Concurrent `processNotificationOutboxBatch` workers using `FOR UPDATE SKIP LOCKED` -> exactly 1 worker claims and delivers each outbox item.
5. Concurrent service ticket update with stale `expectedVersion` rejected.
