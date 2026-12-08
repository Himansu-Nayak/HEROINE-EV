# HEROINE-EV — Phase 23: Reservation Operations

- **Preserved `HELD` Lifecycle:** `HELD` / `PROTOTYPE_HELD` allocations remain non-payment holds.
- **No Manual Payment Bypass:** `canManuallyMarkReservationPaid()` always returns `false`; neither dealer nor admin UI can mark `HELD` reservations `PAID`.
- **Service Operations Queue:** `/admin/service` unifies `SERVICE`, `WARRANTY`, `ROADSIDE`, and `SUPPORT` triage backed by Flyway `V12` `service_requests`.
- **Status:** **VERIFIED**.
