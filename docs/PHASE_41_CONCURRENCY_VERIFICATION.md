# PHASE 41 — CONCURRENCY VERIFICATION

- **Vehicle Reservations (PostgreSQL 17):** 5 simultaneous `POST /api/v1/reservations` calls serialized via `findBySlugAndActiveTrueForUpdate` (`PESSIMISTIC_WRITE`) → `1x 201`, `4x 409`, `1` persisted row (`tests/phase37_fullstack_e2e.mjs` Step 11).
- **Test-Ride Bookings (PostgreSQL 17):** 5 simultaneous `POST /api/v1/test-rides` calls serialized via `findBySlugAndActiveTrueForUpdate` (`PESSIMISTIC_WRITE`) → `1x 201`, `4x 409`, `1` persisted row (`Step 12`).
- **H2 Concurrent Reservation Test (`Phase17BusinessIntegrationTest`):** `2` concurrent threads → `1x 201`, `1x 409`.
- **Lock Scope Note:** `findBySlugAndActiveTrueForUpdate` locks the target `Vehicle` row, serializing concurrent bookings for that vehicle model across threads.
