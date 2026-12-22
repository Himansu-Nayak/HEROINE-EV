# PHASE 40 — DOMAIN WORKFLOW & SERVICE/DEALER AUDIT

- **Customer & Identity:** Registration → SHA-256 verification token → `ACTIVE` user + single `WELCOME_EMAIL` → `HttpOnly` cookie session → password reset → prior session revocation (`401`) & token replay rejection verified.
- **Reservations:** `ReservationService.createReservation` acquires `findBySlugAndActiveTrueForUpdate`, prevents duplicate `(email, vehicle_id, colorway_slug)` in `HELD`/`CONFIRMED`, and persists `HELD` (`72h` expiry).
- **Test Rides:** Fixed `TestRideService.createBooking` in Phase 40 to acquire `findBySlugAndActiveTrueForUpdate` (`PESSIMISTIC_WRITE`) before duplicate check & `SecureRandom` pass-code generation.
- **CRM & Intake Proxies:** All 6 Next.js operational intake proxies (`careers`, `newsletter`, `roadside`, `service-bookings`, `support`, `warranty-claims`) persist cleanly to `crm_leads` via `InquiryController` (`201 Created`) and fail truthfully (`503`) when backend is offline.
- **Dealer Operations:** `DealerController` exposes active dealer directory (`/api/v1/dealers`); `DEALER_ADMIN` platform-admin isolation verified (`403` on `/api/v1/admin/*`) in `Phase36SecurityRegressionTest`.
