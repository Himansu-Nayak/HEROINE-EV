# HEROINE-EV — PHASE 14.1 POSTGRESQL INTEGRATION REPORT

**Date:** 2026-12-01  
**Live `HEROINE-EV` Integration Status:** **VERIFIED & PASSING**

---

## 1. Live Database & Flyway Verification (`PostgreSQL 17.8` on `localhost:5432`)

- **Flyway `flyway_schema_history`:**
  - `1 | 1 | create foundation tables | -1415240164 | t`
  - `2 | 2 | create customer tables | -443652818 | t`
  - `3 | 3 | create vehicle catalog tables | -248712285 | t`
- **Hibernate `ddl-auto: validate`:** Passed cleanly against `HEROINE-EV`.
- **Health Endpoint (`GET http://localhost:8080/actuator/health`):** `200 OK` (`status: UP`, `db: PostgreSQL`, `validationQuery: isValid()`).
- **Vehicle API Against Live PostgreSQL:**
  - `GET /api/v1/vehicles` → `200` (`Veloce Urban`, `Pulse S`, `Apex GT`)
  - `GET /api/v1/vehicles/pulse-s` → `200` (with variants & specs)
  - `GET /api/v1/vehicles/non-existent` → `404 NOT_FOUND` (no stack trace)
- **CRUD & Restart Persistence:** Inserted test user `'crud-restart@heroine-ev.local'`, stopped Spring Boot, verified row persisted in `HEROINE-EV`, updated (`ACTIVE` → `PENDING`), deleted test row (`remaining_test_rows: 0`), and restarted Spring Boot (`200 UP`, `3` vehicles).
- **Unavailable DB Failure Handling:** Verified port `5439` fails fast with `FlywaySqlException` and zero credential leakage.
