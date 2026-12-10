# HEROINE-EV — Phase 26: Transaction Boundary Map

1. **OTP Verification (`POST /api/auth/otp/verify`):**
   - `verifyEmailOtp` runs `SELECT ... FOR UPDATE` on `email_otp_challenges` and atomically sets `consumed_at`.
   - `issueDurableOtpVerificationToken` inserts `otp_verification_grants` with `jti`, `challenge_id`, `email_hash`, `purpose`, `issued_at`, `expires_at`.
2. **Reservation Hold (`POST /api/reservations`):**
   - Step 1: `verifyOtpVerificationToken` (stateless fast check).
   - Step 2: `acquireIdempotencyLock` (`api_idempotency_records` `INSERT ON CONFLICT` + `SELECT FOR UPDATE`). Replays return prior response *before* consuming OTP grant.
   - Step 3: `consumeOtpVerificationToken` (`UPDATE otp_verification_grants SET consumed_at = ... WHERE jti = ... AND consumed_at IS NULL`).
   - Step 4: `createDurableReservationHold` opens one PostgreSQL transaction (`withPgTransaction`) that inserts `api_reservation_holds`, appends `workflow_audit_history`, and inserts `notification_outbox`.
3. **Test Ride (`POST /api/test-rides`) & Service Ticket (`POST /api/service-bookings`):**
   - Equivalent `acquireIdempotencyLock` -> atomic DB transaction (`api_test_ride_bookings` / `api_service_tickets` + `workflow_audit_history` + `notification_outbox`).
4. **Outbox Dispatch (`processNotificationOutboxBatch`):**
   - Separate transaction claims rows via `FOR UPDATE SKIP LOCKED`, updates `DELIVERED` / `RETRY_PENDING` / `FAILED_FINAL`.
