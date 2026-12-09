# HEROINE-EV — Phase 27: Failure-Injection Report

Executed via `tests/phase27_failure_injection.test.mjs`, `tests/phase26_transaction_integrity.test.mjs`, and `tests/phase26_postgres_integration.test.mjs`:

| Scenario | Expected Result | Actual Result | Data Consistency |
| --- | --- | --- | --- |
| PostgreSQL `ECONNREFUSED` during idempotency/reservation | Fail cleanly, no partial rows | Rejected with `ECONNREFUSED` | Clean; zero partial state |
| Production missing/short `OTP_HASH_SECRET` | Fail closed | Throws `OTP_HASH_SECRET` error | No weak signing allowed |
| Production unconfigured PostgreSQL | Fail closed | Throws persistence required error | No silent memory fallback |
| Concurrent `Promise.all` OTP grant consumption | Exactly 1 succeeds | 1 valid, 1 rejected | `consumed_at` set once |
| Concurrent `Promise.all` reservation holds | Exactly 1 succeeds, 1 conflicts | 1 created, 1 `409` (`23505`) | 1 hold, 1 audit, 1 outbox |
| Worker crash (`PROCESSING` lease expired) | Reclaimed & delivered | Reclaimed by `w2` and `DELIVERED` | Zero lost notifications |
| Provider failure exceeding `max_attempts` | `RETRY_PENDING` -> `FAILED_FINAL` | Transitioned to `FAILED_FINAL` | Error recorded; booking preserved |
| Forged/replayed payment webhook | Rejected `401` | Rejected `401` | Zero state mutation |
