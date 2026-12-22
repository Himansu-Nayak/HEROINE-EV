# PHASE 42 — BUSINESS WORKFLOW VERIFICATION MATRIX

| Workflow | Path Traced | Persistence | Status |
|---|---|---|---|
| Customer Registration & Email Verification | `/account/register` → `AuthController` → `AuthService` → `users` + `NotificationWorker` | `users` (`ACTIVE\|true`), `1` `WELCOME_EMAIL` `DELIVERED` | **PASS** |
| Login, `HttpOnly` Cookie, Password Reset | `/account/login` / `forgot-password` / `reset-password` → `auth_sessions` | Prior session `401` revoked, replay rejected | **PASS** |
| Vehicle Catalogue & Pricing Authority | `/vehicles`, `/pricing`, `authoritative-catalog.ts` | `V3` DB vs `vehicles.ts` (`Veloce Urban`: `₹1,14,900` vs `₹1,19,900`) | **BLOCKED (OWNER PRICE DECISION)** |
| Vehicle Reservations (`HELD`) | `/reserve` → `ReservationController` (`PESSIMISTIC_WRITE`) → `reservations` | `1x 201`, `4x 409` on 5-way race; `EXPIRED -> CONFIRMED` blocked (`409`) | **PASS** |
| Test Rides | `/test-ride/book` → `TestRideController` (`PESSIMISTIC_WRITE`) → `test_ride_bookings` | `1x 201`, `4x 409` on 5-way race; `COMPLETED -> CANCELLED` blocked (`409`) | **PASS** |
| CRM & Service/Warranty/Roadside/Support/Careers/Newsletter Intake | `/contact/inquiry` & 6 `/api/*` proxies (`backend-proxy.ts`) → `InquiryController` → `crm_leads` | `201` online (`crm_leads`), `503` offline; full `V12` service/warranty tables live on stacked PR #2 | **PARTIALLY_PERSISTED (PR #1 INTAKE COMPLETE)** |
| Dealer & Admin RBAC | `/api/v1/dealers`, `/api/v1/admin/*` | `403` `CUSTOMER` / `DEALER_ADMIN`, `200` `ADMIN` | **PASS** |
| Payment Gateway & Live Resend / DLT SMS | Fail-closed (`HELD` only on PR #1; `V11` on PR #2) | Local SMTP sink + webhook HMAC verified | **BLOCKED (OWNER CREDENTIALS)** |
