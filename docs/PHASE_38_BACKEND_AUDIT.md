# PHASE 38 — BACKEND FORENSIC AUDIT

**Inspected Modules:** `identity`, `customer`, `reservation`, `testride`, `crm`, `dealer`, `vehicle`, `admin`, `notification`, `common/security`, `common/exception`.

- **Exception Handling (`GlobalExceptionHandler.java`):** Maps validation, bad request, unauthorized (`401`), forbidden (`403`), not found (`404`), conflict (`409`), rate limit (`429`), and unexpected exceptions (`500` with generic message, no stack trace leakage).
- **Rate Limiting (`RateLimiterService.java`):** Bounded `ConcurrentHashMap` (`MAX_BUCKETS = 10_000`) with expired-entry eviction.
- **Concurrency (`ReservationService.java`):** Acquires `PESSIMISTIC_WRITE` (`findBySlugAndActiveTrueForUpdate`) on `Vehicle` before duplicate check and insert; verified with 5-way concurrent duplicate test against PostgreSQL 17 (`1x 201`, `4x 409`, `1` DB row).
