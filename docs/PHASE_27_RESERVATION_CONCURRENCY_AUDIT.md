# HEROINE-EV — Phase 27: Reservation & Test-Ride Concurrency Audit

- **Files Audited:** `src/lib/operations/durable-workflows.ts`, `src/app/api/reservations/route.ts`, `src/app/api/test-rides/route.ts`.
- **Verified Behavior:**
  - Concurrent `Promise.all` reservation holds on PostgreSQL 17 (`HEROINE-EV_TEST`) result in exactly 1 row in `api_reservation_holds`, 1 in `workflow_audit_history`, and 1 in `notification_outbox`; the losing request receives `409 Conflict` via SQLSTATE `23505`.
  - Cancellation (`HELD -> CANCELLED`) and expiry (`expireOverdueReservationHolds`: `HELD -> EXPIRED`) clear `active_lock_key`, permitting subsequent rebooking while blocking illegal post-terminal transitions.
  - Test-ride slot uniqueness (`uq_api_ride_active_lock`) and terminal-state lock release (`CANCELLED`, `COMPLETED`, `NO_SHOW`) verified.
- **Finding (LOW):** `expireOverdueReservationHolds()` is available as a transactional helper; ensure the scheduled expiry job invokes it periodically alongside the Spring Boot `ReservationExpiryScheduler`.
