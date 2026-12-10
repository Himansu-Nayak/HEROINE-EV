# PHASE 41 — REMEDIATION LOG

1. **P41-01 (`ReservationService.java`, `TestRideService.java`):** Enforced explicit `ALLOWED_TRANSITIONS` state-machine maps so terminal states (`EXPIRED`, `CANCELLED`, `COMPLETED`, `NO_SHOW`) reject invalid resurrection/mutation with `ConflictException` (`409`).
2. **P41-02 (`application-test.yml`):** Added `app.notifications.worker-delay-ms: 600000` to eliminate `@Scheduled` `NotificationWorker` background timing races in H2 tests (`Phase17`, `Phase18`).
3. **P41-03 (`Phase41BackendAssuranceTest.java`):** Added 4 comprehensive Spring Boot integration/security tests covering reservation/test-ride state machines, CRM lifecycle, BOLA/IDOR (`Customer A` vs `Customer B`, `DEALER_ADMIN` vs `ADMIN`), `AccountService`, `RateLimiterService`, and `GlobalExceptionHandler`.
