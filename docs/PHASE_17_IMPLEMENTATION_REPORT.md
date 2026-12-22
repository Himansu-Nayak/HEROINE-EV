# HEROINE-EV — Phase 17 Implementation Report
## Public Customer Conversion Experience

**Date:** 2026-12-01  
**Branch:** `main`  
**Status:** IMPLEMENTED & VERIFIED (Local Development / Production Freeze Preserved)

---

## 1. Architectural Overview

Phase 17 connects the public HEROINE-EV customer conversion flows directly to the Phase 16 Spring Boot REST APIs and PostgreSQL `HEROINE-EV` database, replacing static demo arrays and `localStorage` prototypes on the core conversion routes while preserving the Kinetic Telemetry design system.

---

## 2. Modified & Added Files

### 2.1 Backend Enhancements (`backend/src/main/`)
- `backend/src/main/java/com/heroine/ev/vehicle/VehicleRepository.java`
  - Added `findBySlugAndActiveTrueForUpdate(String slug)` with `@Lock(LockModeType.PESSIMISTIC_WRITE)` to serialize concurrent reservation requests per vehicle.
- `backend/src/main/java/com/heroine/ev/testride/TestRideRepository.java`
  - Added `existsByEmailIgnoreCaseAndVehicleIdAndSlotDateAndSlotTimeAndStatus(...)` duplicate guard query.
- `backend/src/main/java/com/heroine/ev/testride/TestRideService.java`
  - Added server-side ISO `slotDate` parsing, past-date rejection (`400 Bad Request`), and active duplicate `SCHEDULED` booking rejection (`409 Conflict`).
- `backend/src/main/java/com/heroine/ev/reservation/ReservationRepository.java`
  - Added `existsByEmailIgnoreCaseAndVehicleIdAndColorwaySlugAndStatusIn(...)` duplicate active hold/confirmed guard.
- `backend/src/main/java/com/heroine/ev/reservation/ReservationService.java`
  - Acquired pessimistic write lock on the target `Vehicle` row and rejected duplicate active (`HELD` / `CONFIRMED`) reservations for the same email, vehicle, and colorway (`409 Conflict`).

### 2.2 Frontend API Client & Conversion Pages (`src/`)
- `src/lib/api/endpoints/business.ts`
  - Added `fetchDealerBySlug(slug)`, `createTestRide(payload)`, `fetchTestRideByPassCode(passCode)`, and `createReservation(payload)` alongside `fetchDealers()`, `submitInquiry()`, `fetchMyTestRides()`, and `fetchMyReservations()`.
- `src/app/(consumer)/dealers/page.tsx`
  - Connected dealer directory to live `fetchDealers()` API with city filters, search by name/city/address, loading/error/empty states, and direct CTAs to `/dealers/[slug]` and `/test-ride/book`.
- `src/components/dealers/DealerDetailClient.tsx`, `src/app/(consumer)/dealers/[slug]/page.tsx`, `src/app/(consumer)/dealers/indiranagar/page.tsx`
  - Implemented dynamic dealer detail view backed by `GET /api/v1/dealers/{slug}`, displaying address, operating hours, contact phone, map link, and vehicle CTAs.
- `src/app/(consumer)/contact/inquiry/page.tsx`
  - Built CRM inquiry form backed by `POST /api/v1/inquiries` with client/server validation, consent checkbox, loading/error states, and real `leadId` receipt.
- `src/app/(consumer)/test-ride/book/page.tsx`
  - Built 4-step preference-based test ride booking journey backed by `fetchVehicles()`, `fetchDealers()`, and `POST /api/v1/test-rides`, displaying the real `passCode` and `SCHEDULED` status.
- `src/app/(consumer)/test-ride/pass/page.tsx`
  - Replaced `localStorage` lookup with live `GET /api/v1/test-rides/pass/{passCode}` lookup.
- `src/app/(consumer)/reserve/page.tsx`
  - Connected configuration & non-payment allocation hold (`HELD`) flow to `POST /api/v1/reservations`.
- `src/app/(dashboard)/account/bookings/page.tsx`
  - Enhanced authenticated customer bookings view with loading, error/401 sign-in prompt, refresh control, status labels, and boarding pass deep links.

### 2.3 Tests
- `backend/src/test/java/com/heroine/ev/Phase17BusinessIntegrationTest.java`
- `tests/phase17_business_client.test.mjs`
- `tests/e2e_routes.mjs` (added `/contact/inquiry` and `/dealers/koramangala`)

---

## 3. Documented Scope & Limitations

1. **Test Ride Scheduling Capacity:** Live bay/slot capacity is not implemented in V1–V7; `/test-ride/book` uses a preference-based scheduling flow where riders select a preferred date and time window subject to studio confirmation.
2. **Reservation Allocation Model:** `reservations` models non-payment allocation holds (`HELD`) rather than serialized chassis inventory deduction or online payment capture.
3. **Notification Delivery:** Outbox events in `notification_events` are persisted with `status = 'PENDING'` (external email/SMS provider delivery is not configured in local dev).
4. **Seeded Dealers:** The 4 seeded studios in PostgreSQL `V6` are development demo locations (`(Demo Location)`) and are displayed as such.
