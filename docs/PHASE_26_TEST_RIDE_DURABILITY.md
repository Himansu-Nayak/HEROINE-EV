# HEROINE-EV — Phase 26: Test-Ride Durability

- **Implementation:** `createDurableTestRideBooking` and `transitionTestRideStatus` in `src/lib/operations/durable-workflows.ts`, wired into `src/app/api/test-rides/route.ts`.
- **Safeguards:**
  - Purpose-bound `TEST_RIDE` OTP grant consumption (`consumeOtpVerificationToken`).
  - Durable `TEST_RIDE` idempotency lock (`api_idempotency_records`).
  - `uq_api_ride_active_lock` (`email_hash + vehicle_slug + slot_date + slot_time`) prevents duplicate active slot bookings.
  - State machine (`SCHEDULED -> CONFIRMED -> COMPLETED | CANCELLED | NO_SHOW`) releases `active_lock_key` upon terminal transitions.
  - Audit trail in `workflow_audit_history` and `TEST_RIDE_BOOKED` outbox event created in the same transaction.
