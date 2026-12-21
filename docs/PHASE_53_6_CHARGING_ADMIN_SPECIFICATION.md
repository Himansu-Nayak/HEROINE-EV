# HEROINE-EV — Phase 53.6 Charging Admin Specification

**Date:** 22 December 2026
**Status:** **DESIGN PROPOSAL ONLY — NOT IMPLEMENTED**

## Scope
A truthful **Charging Station Registry** (NOT live OCPP monitoring):
- Entity fields: `id`, `name`, `district_id` (one of 30 Odisha districts), `city`, `address`, `ownership_type` (`PUBLIC_REPORTED` | `HEROINE_OWNED` | `HEROINE_OPERATED` | `VERIFIED_PARTNER` | `PLANNED`), `operator_name`, `connector_types`, `charging_speed_kw`, `operational_status` (`UNVERIFIED` default), `verification_status`, `source_url`, `evidence_note`, `last_verified_at`, `latitude`/`longitude` (nullable — never fabricated), `is_public`, `version`, timestamps.
- Strict rule: Stations with `verification_status != 'VERIFIED'` must never appear as confirmed HEROINE-EV facilities.
