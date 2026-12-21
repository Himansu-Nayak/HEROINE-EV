# HEROINE-EV — Phase 54.0 Booking Acceptance

**Date:** 22 December 2026

- Fixed real PostgreSQL 17 `LOWER(bytea)` bug in `TestRideRepository.searchAdmin` (`CAST(:status AS string)`, `CAST(:q AS string)`).
- Verified `GET /api/v1/admin/test-rides/paged?page=0&size=15` → `200` in `npm run test:e2e:full` (`task-749`, `exit 0`).
- `/admin/test-rides` List/Calendar UI verified in build & `next start`.
