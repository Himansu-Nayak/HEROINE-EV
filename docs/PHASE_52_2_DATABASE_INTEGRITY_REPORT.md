# HEROINE-EV — Phase 52.2 Database Integrity Report

**Date:** 22 December 2026

## Migration & Schema Status

| Area | Status | Details |
| --- | --- | --- |
| Flyway migrations `V1`–`V13` | **VERIFIED (H2)** | All 13 migrations applied cleanly on H2 in Spring Boot test runs; zero edits made to existing applied migrations (checksums preserved). |
| Disposable PostgreSQL guard | **VERIFIED** | `tests/phase48_disposable_postgres_guard.test.mjs` passed (9/9 assertions). |
| Live PostgreSQL migration test | **BLOCKED** | Not executed in this workspace without an approved live/disposable PostgreSQL run env. |
| Legacy demo dealer rows in `V6` | **BLOCKED (Approval Required)** | `V6__create_dealer_and_crm_tables.sql` seeds demo Bengaluru/Mumbai/Delhi rows. Forward cleanup migration (`V14__...`) intentionally not created or executed without explicit owner approval and production dependency verification. |
| Transaction & row-lock safety | **VERIFIED** | `TestRideService` uses `@Transactional` + `findBySlugAndActiveTrueForUpdate`; `AdminController.updateStatus` atomically updates status and revokes sessions. |
