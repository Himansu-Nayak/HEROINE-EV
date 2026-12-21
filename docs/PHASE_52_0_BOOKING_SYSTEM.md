# HEROINE-EV — Phase 52.0 Booking System

**Date:** 21 December 2026

## 1. Test Ride Booking Lifecycle

### Creation
- Route: `/test-ride/book` → `POST /api/test-rides` → Spring Boot `POST /api/v1/test-rides` (`TestRideService.createBooking`).
- Rate limited (`testride:<ip>`, 10/min).
- Validates non-past ISO date, locks vehicle row (`findBySlugAndActiveTrueForUpdate`), rejects duplicate active `SCHEDULED` booking for the same `(email, vehicle, slotDate, slotTime)`.
- Generates cryptographically random pass code `HRN-<10-HEX>-<PREFIX>`.
- Queues `TEST_RIDE_BOOKED` outbox email and logs `TEST_RIDE_BOOKED` audit event inside the same `@Transactional` boundary.
- Optional direct PG + single-use OTP verification grant supported via `HEROINE_REQUIRE_OTP_GRANT=true`.

### Lookup
- `GET /api/v1/test-rides/pass/{passCode}` (rate limited 20/min).
- Rendered on `/test-ride/pass?code=...`.

### Customer Cancellation (Added in Phase 52.0)
- Endpoint: `POST /api/v1/account/test-rides/{passCode}/cancel` (`@PreAuthorize("hasAuthority('CUSTOMER_PROFILE_READ')")`).
- Strictly verifies `booking.userId == principal.userId` (returns 404 otherwise to prevent cross-account discovery).
- Enforces `SCHEDULED`-only cancellation (returns `409 Conflict` for terminal statuses).
- Queues `TEST_RIDE_CANCELLED` outbox notification and records `TEST_RIDE_CANCELLED_BY_CUSTOMER` audit event.
- UI: Inline confirmation (`Cancel Ride` → `Confirm Cancel` / `Keep`) in `/account/bookings`.

### Admin Status Transitions
- Allowed statuses: `SCHEDULED`, `COMPLETED`, `CANCELLED`, `NO_SHOW` (terminal states cannot reopen).

## 2. Reservations
- Non-payment allocation holds (`HELD` status). No online payment is collected without authorized gateway credentials.

## 3. Honest Availability Policy & Gaps
- Live dealer bay/slot scheduling integration is **not configured**. Time windows on `/test-ride/book` are clearly labelled `(Preferred)` rather than falsely claiming confirmed real-time slot inventory.
- Customer self-service **rescheduling** endpoint is not yet implemented (customers must cancel and re-book or contact staff).
