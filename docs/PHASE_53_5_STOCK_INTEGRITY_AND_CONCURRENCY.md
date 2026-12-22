# HEROINE-EV — Phase 53.5 Stock Integrity & Concurrency

**Date:** 22 December 2026

- **Dual protection:** JPA `@Version` optimistic lock column (`vehicle_inventory.version`) + `LockModeType.PESSIMISTIC_WRITE` (`findByIdForUpdate`) on every adjustment and status change.
- **Database CHECK constraint:** `available_qty >= 0 AND reserved_qty >= 0`.
- **Unique slot constraint:** `UNIQUE (dealer_id, vehicle_id, colorway_slug)` enforced both at DB level and service level (`409 Conflict`).
- **Immutable history:** Every initial seed and stock adjustment writes a permanent row in `inventory_movements`.
