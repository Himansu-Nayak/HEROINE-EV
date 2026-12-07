# HEROINE-EV — PHASE 14.1 DATABASE BASELINE

**Date:** 2026-12-01

| Property | Observed State |
|---|---|
| **PostgreSQL Instance (Port `5432`)** | `postgresql-x64-17` (`PostgreSQL 17.8 on x86_64-windows, 64-bit`), PID `5552` |
| **Secondary Instance (Port `5433`)** | `postgresql-x64-18`, PID `5792` |
| **Target Database & Owner** | `HEROINE-EV` (owner: `HEROINE-EV`) |
| **Pre-Migration Baseline** | `public` schema, `0` pre-existing tables (`Did not find any relations.`) |
| **Pre-Migration Logical Backup** | `HEROINE-EV-phase14-1-backup.dump` (`861 bytes`, `pg_dump -Fc`, exit `0`, verified via `pg_restore --list`, gitignored) |
| **Post-Migration Tables (`12` total)** | `audit_logs`, `customer_addresses`, `customers`, `flyway_schema_history`, `permissions`, `role_permissions`, `roles`, `user_roles`, `users`, `vehicle_specifications`, `vehicle_variants`, `vehicles` |
