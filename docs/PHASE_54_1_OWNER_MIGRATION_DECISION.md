# HEROINE-EV — Phase 54.1 Owner Migration Decision

**Date:** 22 December 2026

- **4 legacy `V6` demo dealer UUIDs:** `66666666-6666-6666-6666-666666666601` (`indiranagar`), `...6602` (`koramangala`), `...6603` (`bandra-west`), `...6604` (`connaught-place`).
- **FK risk:** `dealer_users` & `vehicle_inventory` use `ON DELETE CASCADE`; `test_ride_bookings` uses `NO ACTION`.
- **Option A (Recommended):** `V14` soft-deactivates the 4 UUIDs (`is_active = FALSE`) → `V15` creates `charging_stations` registry.
- **Option B:** Withdraw `V14` proposal → `V14` creates `charging_stations` registry.
- **Status:** Unapplied & awaiting explicit owner decision.
