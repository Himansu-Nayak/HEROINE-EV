# HEROINE-EV — Phase 0: Resend Integration Forensic Audit

**Audit Date:** 2026-12-08
**Branch:** `feat/heroine-resend-email-integration`
**Repository:** `https://github.com/Himansu-Nayak/HEROINE-EV` (Public)

## 1. Existing API Route Inventory (`src/app/api/*`)

| Route | Validation | Persistence | Current Behaviour | Classification |
| --- | --- | --- | --- | --- |
| `/api/careers` | `careerApplicationSchema` | None | Returns `ATS-xxxxx`, `prototypeMode: true` | Prototype boundary |
| `/api/newsletter` | `newsletterSchema` | None | Returns subscription queued JSON, `prototypeMode: true` | Prototype boundary |
| `/api/reservations` | `reservationSchema` | None (real persistence in Spring Boot `/api/v1/reservations`) | Returns `RES-xxxxxx`, `prototypeMode: true` | Prototype boundary |
| `/api/roadside` | `roadsideSchema` | None | Returns `SOS-xxxx`, `prototypeMode: true` | Prototype boundary |
| `/api/service-bookings` | `serviceBookingSchema` | None | Returns `SVC-xxxxx`, `prototypeMode: true` | Prototype boundary |
| `/api/support` | `supportTicketSchema` | None | Returns `SUP-xxxxx`, `prototypeMode: true` | Prototype boundary |
| `/api/test-rides` | `testRideSchema` | None (real persistence in Spring Boot `/api/v1/test-rides`) | Returns `HRN-xxx`, `prototypeMode: true` | Prototype boundary |
| `/api/warranty-claims` | `warrantyClaimSchema` | None | Returns `WRN-xxxx`, `prototypeMode: true` | Prototype boundary |

## 2. Backend Persistence & Notification Architecture (`backend/`)
- Real persistence & rate limiting live in **Spring Boot (`backend/`, `/api/v1/*`) + PostgreSQL (`heroine_ev_db`)**:
  - `TestRideService` → `test_ride_bookings` + `NotificationEvent`
  - `ReservationService` → `reservations` (`HELD`, 72h expiry) + `NotificationEvent`
  - `CrmService` → `crm_leads` + `NotificationEvent`
  - `AuthService` → `users`, `auth_sessions`, `verification_tokens`, `password_reset_tokens`
  - `ProdEmailService` → currently unconfigured SMTP fallback (`WARN` log, zero PII)
- **Missing Dependencies:** `resend` SDK not yet installed in `package.json`.
- **Payment Gateway:** Not integrated (`HELD` non-payment allocation holds only).
- **CRM:** `CrmLead` exists in Spring Boot; Resend is **not** a CRM.
