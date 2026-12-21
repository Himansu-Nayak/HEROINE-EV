# HEROINE-EV — Phase 53.7 Charging Domain Model

**Date:** 22 December 2026
**Status:** **CHARGING DOMAIN DESIGN VERIFIED** (design only — zero runtime tables/APIs created until Flyway sequence approval).

## Separation of Concerns (3 Distinct Status Axes)
1. **`ownership_type`:** `PUBLIC_REPORTED` | `HEROINE_OWNED` | `HEROINE_OPERATED` | `VERIFIED_PARTNER` | `PLANNED`
2. **`verification_status`:** `UNVERIFIED` (default) | `PENDING_REVIEW` | `VERIFIED` | `REJECTED`
3. **`operational_status`:** `UNKNOWN` (default) | `OPERATIONAL` | `NON_OPERATIONAL` | `MAINTENANCE` | `DECOMMISSIONED`

## Core Columns (`charging_stations` — Proposed)
- Identity: `id` (UUID PK), `slug` (unique), `name`, `external_ref` (nullable).
- Location: `district_id` (1 of 30 Odisha districts), `city`, `address`, `latitude`/`longitude` (nullable, never fabricated), `coordinate_source`, `location_verified` (boolean default false).
- Technical: `connector_types`, `power_rating_kw` (nullable), `speed_class` (`FAST` | `SLOW` | `UNKNOWN`), `connector_count` (nullable).
- Evidence: `source_title`, `source_url`, `evidence_note`, `verified_by_user_id`, `verified_at`, `last_checked_at`.
- Governance: `is_public` (default false), `version` (`@Version`), `created_at`, `updated_at`.
