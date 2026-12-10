# PHASE 42 — TRANSACTION ROLLBACK REPORT

`@Transactional` rollback behavior verified in `Phase41BackendAssuranceTest`, `Phase42NotificationAndSecurityTest`, and `tests/phase37_fullstack_e2e.mjs`: invalid transitions (`ConflictException` / `BadRequestException`), missing targets (`ResourceNotFoundException`), and duplicate active bookings (`ConflictException`) leave zero partial rows in PostgreSQL/H2.
