# HEROINE-EV — PHASE 14.1 FLYWAY MIGRATION REVIEW

**Date:** 2026-12-01  
**Reviewed Files:**
- `backend/src/main/resources/db/migration/V1__create_foundation_tables.sql`
- `backend/src/main/resources/db/migration/V2__create_customer_tables.sql`
- `backend/src/main/resources/db/migration/V3__create_vehicle_catalog_tables.sql`

---

## 1. PostgreSQL 17/18 Compatibility & Safety Review

- **Destructive Commands:** **0** (`DROP`, `TRUNCATE`, `DELETE` absent across V1–V3).
- **Data Types:** Standard `UUID`, `VARCHAR`, `BOOLEAN`, `INTEGER`, `TIMESTAMP WITH TIME ZONE` — 100% compatible with PostgreSQL 17 and 18.
- **Constraints & Indexes:** Explicit `PRIMARY KEY`, `FOREIGN KEY`, `UNIQUE`, `CHECK`, and B-tree indexes.
- **Seed Idempotency:** `V1` inserts 3 roles (`CUSTOMER`, `DEALER_ADMIN`, `ADMIN`) and `V3` inserts 3 vehicles, 4 variants, and 4 specs with fixed UUIDs. Because Flyway runs each versioned migration exactly once in a transaction, no duplicate seed records are created on clean runs.
- **Existing Schema Safety (`application.yml`):** `spring.flyway.baseline-on-migrate: true` ensures that if `HEROINE-EV` already contains pre-existing tables, Flyway creates `flyway_schema_history` safely without failing. **Action before running:** inspect `HEROINE-EV` for any pre-existing `users`, `customers`, or `vehicles` tables first so `V1`–`V3` do not collide with identically named pre-existing tables.
