# PHASE 40 — CONCURRENCY AUDIT

- **Vehicle Reservations:** 5 simultaneous duplicate `POST /api/v1/reservations` calls against PostgreSQL 17 serialized via `findBySlugAndActiveTrueForUpdate` → `1x 201`, `4x 409`, `1` persisted row.
- **Test-Ride Bookings:** Fixed `TestRideService.createBooking` to use `findBySlugAndActiveTrueForUpdate`; 5 simultaneous duplicate `POST /api/v1/test-rides` calls against PostgreSQL 17 verified in `tests/phase37_fullstack_e2e.mjs` Step 12.
- **Rate Limiter:** `RateLimiterService` uses bounded `ConcurrentHashMap` (`MAX_BUCKETS = 10_000`); suitable for single-instance deployment (multi-instance shared store deferred until horizontal scaling).
