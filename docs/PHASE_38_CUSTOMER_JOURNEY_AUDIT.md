# PHASE 38 — CUSTOMER JOURNEY AUDIT

All end-to-end journeys verified against live PostgreSQL 17 (`tests/phase37_fullstack_e2e.mjs` Steps 1–10, exit code `0`):
1. **Account Registration & Email Link Verification:** `users` `ACTIVE|true`, `1` `WELCOME_EMAIL` `DELIVERED`.
2. **Login & `HttpOnly` Session Cookie:** Verified `httpOnly: true` cookie and `/api/v1/auth/me` `200`.
3. **Password Recovery & Session Revocation:** Reset link consumed once, old session cookie returned `401`, replay rejected, new password succeeded.
4. **Vehicle Reservation (`/reserve`):** `HELD` row persisted in `reservations`; duplicate conflict alert verified in UI.
5. **Test Ride (`/test-ride/book`):** Row persisted in `test_ride_bookings`.
6. **Customer Inquiry (`/contact/inquiry`):** Row persisted in `crm_leads`.
7. **Eliminated `/api/*` Proxy Routes (`/api/newsletter`, `/api/support`, `/api/service-bookings`, `/api/warranty-claims`, `/api/roadside`, `/api/careers`):** All 6 returned `201 Created` (`persisted: true`) and persisted `6` rows into `crm_leads`.
8. **Admin RBAC (`/api/v1/admin/users`, `/admin`):** `403` for `CUSTOMER`, `200` for `ADMIN`.
9. **11-Viewport Responsive Audit (`320px`–`1920px`):** `<= 2px` overflow, `0` page errors, `0` unexpected console errors.
