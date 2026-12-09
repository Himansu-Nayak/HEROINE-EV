# HEROINE-EV — Phase 26: Database Integrity

- **Migrations Reviewed:** `V1` through `V13`. Existing `V1`–`V12` were left untouched.
- **New Migration:** `backend/src/main/resources/db/migration/V13__phase26_transaction_integrity.sql` adds:
  - `otp_verification_grants` (UUID PK `jti`, indexes on `(email_hash, purpose)` and `expires_at`).
  - `api_idempotency_records` (`UNIQUE (caller_scope, operation_type, idempotency_key)`, `CHECK` on `status`).
  - `api_reservation_holds` (`uq_api_reservation_code`, `uq_api_res_active_lock`, `CHECK` on `status`).
  - `api_test_ride_bookings` (`uq_api_test_ride_pass`, `uq_api_ride_active_lock`, `CHECK` on `status`).
  - `api_service_tickets` (`uq_api_service_ticket_code`, `CHECK` on `workflow_status`).
  - `workflow_audit_history` (indexed on `(entity_type, entity_code, created_at)`).
  - `notification_outbox` (`uq_notification_outbox_idem`, `CHECK` on `status`, poll index on `(status, next_retry_at)`).
- **Compatibility:** Verified against both Flyway + H2 (`mvn test`) and real **PostgreSQL 17** (`HEROINE-EV_TEST`, `V8`–`V13` applied with zero errors).
