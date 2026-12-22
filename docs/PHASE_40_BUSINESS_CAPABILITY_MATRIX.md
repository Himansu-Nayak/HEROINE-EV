# PHASE 40 — BUSINESS CAPABILITY MATRIX

| Domain / Capability | Frontend | API / Proxy | Backend / DB | Operational Status |
|---|---|---|---|---|
| Customer Registration & Email Verification | `/account/register`, `/account/verify-email` | `POST /api/v1/auth/register`, `/verify-email` | `AuthController` → `users`, `verification_tokens`, `notification_events` | **IMPLEMENTED_AND_VERIFIED** |
| Login, `HttpOnly` Session, Password Reset | `/account/login`, `/account/forgot-password`, `/account/reset-password` | `POST /api/v1/auth/login`, `/forgot-password`, `/reset-password` | `AuthController` → `auth_sessions`, `password_reset_tokens` | **IMPLEMENTED_AND_VERIFIED** |
| Vehicle Catalogue & Pricing Authority | `/vehicles`, `/pricing`, `authoritative-catalog.ts` | `GET /api/v1/vehicles` | `VehicleController` → `vehicles`, `vehicle_variants` | **BLOCKED_BY_EXTERNAL_CONFIGURATION** (Veloce Urban price `₹1,14,900` vs `₹1,19,900` awaits owner decision) |
| Vehicle Reservations (`HELD`) | `/reserve` | `POST /api/v1/reservations`, `/api/reservations` | `ReservationController` (`PESSIMISTIC_WRITE`) → `reservations` | **IMPLEMENTED_AND_VERIFIED** |
| Test Ride Scheduling | `/test-ride/book` | `POST /api/v1/test-rides`, `/api/test-rides` | `TestRideController` (`PESSIMISTIC_WRITE` fixed in P40) → `test_ride_bookings` | **IMPLEMENTED_AND_VERIFIED** |
| CRM & Service/Support/Careers/Newsletter Intake | `/contact/inquiry`, `/api/{careers,newsletter,roadside,service-bookings,support,warranty-claims}` | `POST /api/v1/inquiries`, `backend-proxy.ts` | `InquiryController` → `crm_leads`, `audit_logs`, `notification_events` | **PARTIALLY_PERSISTED** (intake persisted to `crm_leads` on PR #1; dedicated service/warranty lifecycle tables `V12` exist on stacked PR #2 branch) |
| Admin RBAC & User Management | `/admin/*` | `GET /api/v1/admin/users` | `AdminController`, `AdminBusinessController` | **IMPLEMENTED_AND_VERIFIED** |
| Payment Gateway & Live SMS/Resend | `/reserve` (`HELD` only) | Fail-closed / local SMTP sink | `ProdEmailService`, `NotificationWorker` | **BLOCKED_BY_EXTERNAL_CONFIGURATION** |
