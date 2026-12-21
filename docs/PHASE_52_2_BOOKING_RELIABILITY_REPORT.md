# HEROINE-EV — Phase 52.2 Booking Reliability Report

**Date:** 22 December 2026

## Verification Matrix

| Scenario | Classification | Evidence |
| --- | --- | --- |
| Create booking (DB-backed, vehicle row lock, unique `HRN-...` passCode) | **VERIFIED** | `Phase16BusinessIntegrationTest`, `Phase52CustomerBookingLifecycleTest` |
| Duplicate slot prevention (same email + vehicle + date + time + `SCHEDULED`) | **VERIFIED** | Enforced in `TestRideService.createBooking` and `rescheduleForUser` |
| Customer self-service rescheduling | **VERIFIED** | `Phase52CustomerBookingLifecycleTest` (`200 OK`, past-date `400`) |
| Customer self-service cancellation | **VERIFIED** | `Phase52CustomerBookingLifecycleTest` (`200 OK`, repeat `409`) |
| Cross-account ownership isolation | **VERIFIED** | Different customer receives `404 Not Found` on cancel & reschedule |
| Terminal-state guards | **VERIFIED** | Cancel/reschedule on `CANCELLED` booking returns `409 Conflict` |
| Notification outbox queueing on create/reschedule/cancel | **VERIFIED** | Queued inside `@Transactional` boundary (`TEST_RIDE_BOOKED`, `TEST_RIDE_RESCHEDULED`, `TEST_RIDE_CANCELLED`) |
| Live confirmation email delivery | **BLOCKED** | Requires `RESEND_API_KEY` |
| Live dealer bay/slot availability | **BLOCKED** | Preferred windows only; no live dealer scheduling feed |
| Multi-node PostgreSQL concurrency stress test | **BLOCKED** | Requires live PostgreSQL instance |
