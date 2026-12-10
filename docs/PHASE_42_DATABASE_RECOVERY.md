# PHASE 42 — DATABASE RECOVERY & TRANSACTION ROLLBACK

- **PostgreSQL 17:** `V1`–`V9` live schema + `V1`–`V13` combined migration compatibility (`46` tables) verified cleanly; temporary databases dropped.
- **Concurrency:** 5-way concurrent duplicate reservations (`Step 11`) and 5-way concurrent duplicate test rides (`Step 12`) serialized via `PESSIMISTIC_WRITE` (`1x 201`, `4x 409`, `1` DB row each).
- **Rollback:** `@Transactional` service methods roll back cleanly on `BadRequestException`, `ConflictException`, `UnauthorizedException`, and `ResourceNotFoundException` without partial rows.
