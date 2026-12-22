# HEROINE-EV — Phase 54.0 Inventory Acceptance

**Date:** 22 December 2026

- Verified in `npm run test:e2e:full` (`task-749`, `exit 0`) against real **PG 17.8**:
  - `GET /api/v1/admin/dealers` → `200` (after fixing PG `LOWER(bytea)` bug in `DealerRepository.java`).
  - `POST /api/v1/admin/inventory` (`qty=4`) → `201`.
  - Duplicate slot → `409`.
  - Negative adjustment (`-20`) → `400`.
  - Valid adjustment (`+5` → `9`) → `200`.
  - `GET /{id}/movements` → `2` immutable records.
  - Independent `psql`: `inventory = 9|2 movements`.
