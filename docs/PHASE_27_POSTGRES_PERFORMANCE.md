# HEROINE-EV — Phase 27: PostgreSQL Pool & Performance Audit

- **File Audited:** `src/lib/email/pg-pool.ts`.
- **Findings & Fixes:**
  1. **HIGH (Fixed in Phase 27):** `Pool` previously lacked an `'error'` event listener, meaning an idle client drop could emit an unhandled `'error'` event in Node.js. Added `pool.on('error', ...)` handler.
  2. **MEDIUM (Fixed in Phase 27):** `Pool` previously had no `connectionTimeoutMillis` or `statement_timeout`, risking indefinite hangs under pool exhaustion or slow queries. Added `connectionTimeoutMillis: 5_000` and `statement_timeout: 10_000`.
- **EXPLAIN ANALYZE Results (`heroine_p27_fresh`):**
  - `otp_verification_grants` atomic update: `Index Scan` (`0.969 ms`).
  - `api_idempotency_records` `FOR UPDATE`: `Index Scan using uq_api_idempotency_scope_op_key` (`0.046 ms`).
  - `api_reservation_holds` expiry sweep: `Bitmap Index Scan` (`0.085 ms`).
  - `notification_outbox` poll (`LOW`): `Seq Scan` (`0.133 ms`) due to `OR` predicate across `status`; acceptable for small/moderate outbox queues and can be split into `UNION ALL` if queue volume grows large.
