# HEROINE-EV — DATABASE DESIGN

**Date:** 2026-12-01  
**Target Database:** Existing PostgreSQL `HEROINE-EV`

## 1. Conventions & Standards

- **Naming:** `snake_case` plural table names (`users`, `customer_addresses`, `vehicle_variants`), `snake_case` columns, explicit `pk_<table>`, `fk_<child>_<parent>`, `uq_<table>_<col>`, `idx_<table>_<col>`.
- **Primary Keys:** `UUID` generated at application/DB boundary (`uuid` column type).
- **Timestamps:** `created_at` and `updated_at` (`TIMESTAMP WITH TIME ZONE NOT NULL`).
- **Soft-Delete Policy:** Foundation identity/customer tables support `deleted_at` (`NULL` = active) only where audit retention requires it; `audit_logs` is append-only (never deleted).
- **Migration Strategy:** Forward-only Flyway migrations (`V1__`, `V2__`, `V3__`) in `backend/src/main/resources/db/migration/`. Never edit applied migrations or drop existing data.
- **Backup & Restore:** Pre-migration `pg_dump -Fc` snapshot + automated daily PITR WAL archiving on PostgreSQL `HEROINE-EV` before production cutover.
