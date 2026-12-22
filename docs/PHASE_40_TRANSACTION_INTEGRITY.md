# PHASE 40 — TRANSACTION INTEGRITY & DATABASE CONSISTENCY

- **Pessimistic Locking:** Both `ReservationService.createReservation` and `TestRideService.createBooking` (fixed in Phase 40) acquire `findBySlugAndActiveTrueForUpdate` (`PESSIMISTIC_WRITE`) on `Vehicle` inside `@Transactional` before duplicate checks and inserts.
- **PostgreSQL 17 Schema:** `V1`–`V9` validated on empty PostgreSQL 17.8 DB + `V1`–`V13` combined compatibility verified (`46` tables). Temporary DBs dropped cleanly.
