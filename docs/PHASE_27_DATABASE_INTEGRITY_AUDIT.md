# HEROINE-EV — Phase 27: Database Integrity Audit

- **Fresh Migration Test:** Executed `V1` through `V13` from scratch against an isolated empty PostgreSQL 17 database (`heroine_p27_fresh`). All 13 scripts succeeded, creating `46` tables with zero errors.
- **V13 Tables Audited:** `otp_verification_grants`, `api_idempotency_records`, `api_reservation_holds`, `api_test_ride_bookings`, `api_service_tickets`, `workflow_audit_history`, `notification_outbox`.
- **Invariants Verified:**
  - `uq_api_res_active_lock` and `uq_api_ride_active_lock` enforce single active hold/slot at the DB constraint level, independent of application code, while allowing `NULL` on terminal states (`CANCELLED`, `EXPIRED`, `COMPLETED`, `NO_SHOW`).
  - `uq_api_idempotency_scope_op_key` enforces `(caller_scope, operation_type, idempotency_key)` uniqueness.
  - `uq_notification_outbox_idem` prevents duplicate outbox enqueues.
- **Finding (LOW):** `workflow_audit_history` is intentionally append-only without FK cascade so audit records survive parent cleanup.
