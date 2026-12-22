# HEROINE-EV — Phase 26: Data Persistence Audit

| State Store | Phase 25 Classification | Phase 26 Classification | Notes |
| --- | --- | --- | --- |
| OTP Challenges (`email_otp_challenges`) | PostgreSQL-persisted (with memory fallback) | PostgreSQL-persisted (`V10`) | `assertDurablePersistenceReady()` fails closed in production |
| OTP Verification Grants (`otp_verification_grants`) | Stateless HMAC (replayable) | PostgreSQL-persisted (`V13`) | Single-use `jti` atomic `UPDATE ... WHERE consumed_at IS NULL` |
| API Idempotency (`api_idempotency_records`) | Process memory (`idempotencyResponses` Map) | PostgreSQL-persisted (`V13`) | `caller_scope + operation_type + idempotency_key` unique |
| Reservation Holds (`api_reservation_holds`) | Process memory (`activeHolds` Map) | PostgreSQL-persisted (`V13`) | `uq_api_res_active_lock` prevents duplicate active holds |
| Test Rides (`api_test_ride_bookings`) | Process memory (`activeTestRides` Map) | PostgreSQL-persisted (`V13`) | `uq_api_ride_active_lock` prevents duplicate slot bookings |
| Service Tickets (`api_service_tickets`) | Ephemeral JSON response | PostgreSQL-persisted (`V13`) | 30-district Odisha routing + optimistic locking `version` |
| Notification Outbox (`notification_outbox`) | Direct inline call | PostgreSQL-persisted (`V13`) | Enqueued in business transaction; `SKIP LOCKED` worker |
| Payment Webhooks (`payment_webhook_events`) | Stateless signature check | PostgreSQL-persisted (`V11`) | Deduplicated on `(provider, event_id)` |
| Redis | Not present | Not added | PostgreSQL 17 provides required ACID & locking guarantees |
