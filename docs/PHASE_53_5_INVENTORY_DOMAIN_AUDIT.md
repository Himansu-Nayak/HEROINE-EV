# HEROINE-EV — Phase 53.5 Inventory Domain Audit

**Date:** 22 December 2026
**Branch:** `feat/phase49-odisha-wide-brand-transformation`
**Baseline Commit:** `53ec8bf`

## Existing V12 Schema Discovered
- **`vehicle_inventory`** (`V12`): `id` UUID PK, `dealer_id` FK (`ON DELETE CASCADE`), `vehicle_id` FK, `variant_id` nullable FK, `colorway_slug`, `available_qty` (`>= 0` CHECK), `reserved_qty` (`>= 0` CHECK), `status` (default `'UNVERIFIED'`), `version` (`@Version` BIGINT), `UNIQUE (dealer_id, vehicle_id, colorway_slug)`.
- **`inventory_movements`** (`V12`): immutable stock adjustment history (`inventory_id`, `delta_available`, `delta_reserved`, `reason`, `actor_user_id`, `created_at`).
- Zero new Flyway migrations required; `V1`–`V13` untouched.
