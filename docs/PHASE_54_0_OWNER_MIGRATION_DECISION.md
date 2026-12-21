# HEROINE-EV — Phase 54.0 Owner Migration Decision Brief

**Date:** 22 December 2026

- **4 legacy `V6` demo dealer UUIDs:** `...6601` (`indiranagar`), `...6602` (`koramangala`), `...6603` (`bandra-west`), `...6604` (`connaught-place`).
- **FK risk:** `dealer_users` & `vehicle_inventory` use `ON DELETE CASCADE`; `test_ride_bookings` uses `NO ACTION`.
- **Option A (Recommended):** `V14` soft-deactivates the 4 rows (`is_active = FALSE`) after read-only FK check → `V15` creates `charging_stations` registry.
- **Option B:** Withdraw `V14` proposal → allocate `V14` to `charging_stations` registry.
- Neither `V14` nor `V15` created or applied; awaiting explicit owner selection.
