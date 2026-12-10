# PHASE 35 — CUSTOMER JOURNEY QA REPORT

Verified end-to-end via `tests/phase37_fullstack_e2e.mjs` (Playwright Chromium → Next.js → Spring Boot → PostgreSQL 17 → Local SMTP Sink):
1. **Registration → Verification Link → Welcome Email:** **PASS** (`ACTIVE|true` in `users`, `1` `WELCOME_EMAIL` `DELIVERED` in `notification_events`).
2. **Login → HttpOnly Cookie → Password Recovery → Revocation:** **PASS** (`401` on prior cookie after reset, replay rejected, new password succeeds).
3. **Vehicle Reservation (`/reserve`):** **PASS** (`HELD` row persisted in `reservations`; duplicate conflict alert `[role="alert"]` shown in UI).
4. **Test Ride Booking (`/test-ride/book`):** **PASS** (`1` row persisted in `test_ride_bookings`).
5. **Customer Inquiry (`/contact/inquiry`):** **PASS** (`1` row persisted in `crm_leads`).
6. **Admin RBAC (`/api/v1/admin/users`, `/admin`):** **PASS** (`403` rider / `200` admin).
