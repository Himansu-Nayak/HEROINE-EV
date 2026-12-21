# HEROINE-EV — Phase 53.7 Charging API Specification

**Date:** 22 December 2026
**Status:** **SPECIFICATION ONLY — NOT IMPLEMENTED**

## Proposed Endpoints
| Method & Path | Auth | Behavior |
| --- | --- | --- |
| `GET /api/v1/charging/stations` | Public | Returns only `is_public = true` AND `verification_status = 'VERIFIED'` stations (filterable by `district_id`, `ownership_type`, `speed_class`). |
| `GET /api/v1/admin/charging/stations` | `ADMIN` / `SUPER_ADMIN` | Paginated list of all stations including unverified/planned. |
| `POST /api/v1/admin/charging/stations` | `ADMIN` / `SUPER_ADMIN` | Creates station with default `verification_status = 'UNVERIFIED'`, `operational_status = 'UNKNOWN'`, `is_public = false`. Audited. |
| `PUT /api/v1/admin/charging/stations/{id}` | `ADMIN` / `SUPER_ADMIN` | Updates station fields (never allows setting `is_public = true` unless `verification_status = 'VERIFIED'`). Audited. |
| `PATCH /api/v1/admin/charging/stations/{id}/verification` | `SUPER_ADMIN` | Transitions `verification_status` with mandatory `evidence_note` & `source_url`. Audited. |
| `PATCH /api/v1/admin/charging/stations/{id}/operational-status` | `ADMIN` / `SUPER_ADMIN` | Updates `operational_status` independently of ownership & verification. Audited. |

**Note:** Static registry only — **no OCPP or live charger availability claims**.
