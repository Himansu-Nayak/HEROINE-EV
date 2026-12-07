# HEROINE-EV — Phase 17 Security & Data-Integrity Audit

**Date:** 2026-12-01  
**Scope:** Phase 16 & Phase 17 Dealer, CRM Inquiry, Test Ride, Reservation, Notification Outbox, and Account Ownership

---

## 1. Authorization & Access Control

- **Public Endpoints (`SecurityConfig.java`):**
  - `GET /api/v1/vehicles/**`
  - `GET /api/v1/dealers/**`
  - `POST /api/v1/inquiries`
  - `POST /api/v1/test-rides`
  - `GET /api/v1/test-rides/pass/**`
  - `POST /api/v1/reservations`
- **Customer-Protected Endpoints:**
  - `GET /api/v1/account/test-rides` and `GET /api/v1/account/reservations` require `@PreAuthorize("hasAuthority('CUSTOMER_PROFILE_READ')")` and filter strictly by `principal.userId()`.
  - Verified in `Phase17BusinessIntegrationTest` that Customer B cannot see Customer A's reservations.
- **Admin-Protected Endpoints:**
  - `/api/v1/admin/**` requires `ROLE_ADMIN` in `SecurityConfig` and `ADMIN_USER_READ` / `ADMIN_USER_UPDATE` / `ADMIN_AUDIT_READ` authorities.
  - Verified in `Phase17BusinessIntegrationTest` that an authenticated `CUSTOMER` receives `403 Forbidden` on `/api/v1/admin/leads`.

---

## 2. Reservation & Test Ride Data Integrity

- **Test Ride Validation & Duplicate Guard:**
  - `TestRideService.createBooking` validates `slotDate` as `YYYY-MM-DD`, rejects past dates (`400 Bad Request`), verifies active vehicle and dealer slugs (`404 Not Found`), and blocks duplicate active `SCHEDULED` bookings for the same email + vehicle + date + time (`409 Conflict`).
- **Reservation Concurrency & Duplicate Guard:**
  - `ReservationService.createReservation` acquires a `PESSIMISTIC_WRITE` lock on the target `Vehicle` row via `VehicleRepository.findBySlugAndActiveTrueForUpdate` and rejects duplicate active (`HELD` or `CONFIRMED`) reservations for the same email + vehicle + colorway (`409 Conflict`).
  - Tested under concurrent execution (`ExecutorService` + `CountDownLatch` with 2 simultaneous requests) in `Phase17BusinessIntegrationTest`: 1 returns `201 Created`, 1 returns `409 Conflict`.
- **Database Migration Safety:**
  - Flyway migrations `V1–V7` remain untouched and immutable. No destructive SQL (`DROP`, `TRUNCATE`, `DELETE`) was executed.

---

## 3. Notification Outbox Integrity

- `NotificationEventService.queue(...)` records `INQUIRY_RECEIVED`, `TEST_RIDE_BOOKED`, and `RESERVATION_HELD` events in `notification_events` with `status = 'PENDING'`.
- Events are never marked `SENT` without an actual provider delivery, and UI confirmation screens accurately state that notification delivery is queued.
