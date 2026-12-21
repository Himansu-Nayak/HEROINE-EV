# HEROINE-EV — Phase 54.0 Vehicle Acceptance

**Date:** 22 December 2026

- Verified in `npm run test:e2e:full` (`task-749`, `exit 0`) against real **PG 17.8**:
  - `POST /api/v1/admin/vehicles` → `201`
  - Duplicate slug → `409`
  - Public `GET /api/v1/vehicles/{slug}` → `200`
  - `PUT` update (`122500 INR`) → `200`
  - `PATCH active=false` → public `404`
  - `PATCH active=true` → public `200`
  - Independent `psql`: `COUNT(*) = 1` with `base_price_inr = 122500 AND is_active = TRUE`.
