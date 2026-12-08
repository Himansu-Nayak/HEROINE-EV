# HEROINE-EV — Phase 17 API Integration Report

**Date:** 2026-12-01  
**Base URL:** `http://127.0.0.1:8080/api/v1`

| Frontend Route | Client Function (`src/lib/api/endpoints/`) | Backend Endpoint | Method | Auth | Status |
| --- | --- | --- | --- | --- | --- |
| `/dealers` | `fetchDealers()` | `/api/v1/dealers` | `GET` | Public | Verified (`4` studios) |
| `/dealers/[slug]`, `/dealers/indiranagar` | `fetchDealerBySlug(slug)` | `/api/v1/dealers/{slug}` | `GET` | Public | Verified (`indiranagar`) |
| `/contact/inquiry` | `submitInquiry(payload)` | `/api/v1/inquiries` | `POST` | Public (optional session) | Verified (`201 Created`) |
| `/test-ride/book` | `fetchVehicles()`, `fetchDealers()`, `createTestRide(payload)` | `/api/v1/vehicles`, `/api/v1/dealers`, `/api/v1/test-rides` | `GET` / `POST` | Public (optional session) | Verified (`201 Created`) |
| `/test-ride/pass` | `fetchTestRideByPassCode(passCode)` | `/api/v1/test-rides/pass/{passCode}` | `GET` | Public | Verified (`200 OK`) |
| `/reserve` | `fetchDealers()`, `createReservation(payload)` | `/api/v1/dealers`, `/api/v1/reservations` | `GET` / `POST` | Public (optional session) | Verified (`201 Created`) |
| `/account/bookings` | `fetchMyTestRides()`, `fetchMyReservations()` | `/api/v1/account/test-rides`, `/api/v1/account/reservations` | `GET` | Customer Session | Verified (`401` unauth / `200` auth) |
