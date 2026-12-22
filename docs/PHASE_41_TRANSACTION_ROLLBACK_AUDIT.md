# PHASE 41 — TRANSACTION ROLLBACK & DATABASE INTEGRITY

- `@Transactional` boundaries on `ReservationService`, `TestRideService`, `CrmService`, `AuthService`, and `AccountService` roll back cleanly on `BadRequestException`, `ConflictException`, `UnauthorizedException`, and `ResourceNotFoundException` (verified across `Phase41BackendAssuranceTest` and `Phase37` full-stack tests).
- PostgreSQL 17 `V1`–`V9` live schema + `V1`–`V13` combined migration compatibility (`46` tables) verified; temporary test databases dropped cleanly.
- `application-test.yml`: Configured `app.notifications.worker-delay-ms: 600000` so background `@Scheduled` `NotificationWorker` does not race deterministic H2 assertion tests.
