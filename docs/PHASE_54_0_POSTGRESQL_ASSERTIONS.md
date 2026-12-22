# HEROINE-EV — Phase 54.0 PostgreSQL Assertions

**Date:** 22 December 2026

Executed independently via `psql` after Playwright run (`task-749`, `exit 0`):
- `vehicles`: `1` row matching `e2e-a9feba92`, `base_price_inr = 122500`, `is_active = TRUE`.
- `vehicle_inventory` + `inventory_movements`: `available_qty = 9`, `movement_count = 2`.
- `auth_sessions`: `revoked_sessions = 1` for ephemeral admin.
- Flyway `V1`–`V13` untouched and applied cleanly on native PG 17.8.
