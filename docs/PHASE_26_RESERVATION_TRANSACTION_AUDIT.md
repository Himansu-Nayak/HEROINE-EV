# HEROINE-EV — Phase 26: Reservation Transaction Audit

- **Implementation:** `createDurableReservationHold`, `transitionReservationStatus`, and `expireOverdueReservationHolds` in `src/lib/operations/durable-workflows.ts`, wired into `src/app/api/reservations/route.ts`.
- **State Model:** `CONFIGURATION_CREATED -> RESERVATION_REQUESTED -> HELD -> CONFIRMED | PAYMENT_PENDING -> PAYMENT_CAPTURED -> CANCELLED | EXPIRED`. Held reservations are never marked paid or confirmed without authoritative transition.
- **Concurrency & Inventory:** `uq_api_res_active_lock` (`email_hash + vehicle_slug + colorway_slug`) enforces one active hold per customer+configuration at the PostgreSQL constraint level; `CANCELLED` and `EXPIRED` clear `active_lock_key` so subsequent holds are permitted. Unverified vehicle inventory preserves enquiry/hold semantics without fabricating stock.
- **Audit & Outbox:** Every creation and state transition writes to `workflow_audit_history` and enqueues `RESERVATION_HELD` to `notification_outbox` in the same database transaction.
