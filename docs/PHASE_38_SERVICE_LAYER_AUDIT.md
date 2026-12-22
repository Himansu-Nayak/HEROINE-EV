# PHASE 38 — SERVICE LAYER AUDIT

- **`ReservationService.java`:** `@Transactional`, rate-limited (`10/60s` per IP), acquires `findBySlugAndActiveTrueForUpdate` lock, checks active duplicate `(email, vehicle_id, colorway_slug, status in HELD/CONFIRMED)`, saves `HELD` with 72h expiry, queues `RESERVATION_HELD` notification, and writes `RESERVATION_CREATED` audit log.
- **`TestRideService.java`:** `@Transactional`, rate-limited (`10/60s` per IP), validates `slotDate` (ISO format, not in past), checks duplicate active booking, generates `SecureRandom` 40-bit pass code, persists `test_ride_bookings`, queues notification, writes audit log.
- **`CrmService.java`:** `@Transactional`, rate-limited (`10/60s` per IP), persists `crm_leads`, queues `INQUIRY_RECEIVED`, writes `INQUIRY_SUBMITTED` audit log.
- **`AuthService.java`:** SHA-256 hashed verification/reset tokens, invalidates all unused reset tokens and revokes all active sessions on password reset, queues `WELCOME_EMAIL` upon verification.
