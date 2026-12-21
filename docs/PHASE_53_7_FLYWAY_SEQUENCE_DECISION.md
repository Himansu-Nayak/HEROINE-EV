# HEROINE-EV — Phase 53.7 Flyway Sequence Decision

**Date:** 22 December 2026
**Status:** **AWAITING OWNER DECISION** (`V1`–`V13` untouched; no `V14` or `V15` created or applied).

## Option A — `V14` Legacy Dealer Cleanup Approved (Recommended)
1. `V14__deactivate_non_odisha_demo_dealers.sql`: non-destructive soft-deactivation (`is_active = FALSE`) of the 4 `V6` demo UUIDs (after owner runs the Phase 53.2 read-only FK count check).
2. `V15__create_charging_stations_registry.sql`: creates `charging_stations` table per `PHASE_53_7_CHARGING_DOMAIN_MODEL.md`.
3. Validate full `V1`–`V15` sequence on disposable PostgreSQL 17.8 before any staging/production execution.

## Option B — `V14` Legacy Dealer Cleanup Declined
1. Explicitly withdraw the unapproved Phase 53.2 `V14` dealer-deactivation proposal.
2. Allocate `V14__create_charging_stations_registry.sql` directly to the charging registry.
3. Validate `V1`–`V14` on disposable PostgreSQL 17.8.
