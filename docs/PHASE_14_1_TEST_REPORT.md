# HEROINE-EV — PHASE 14.1 TEST REPORT

**Date:** 2026-12-01

| Category | Environment | Result | Notes |
|---|---|---|---|
| **Live PostgreSQL Startup & Flyway V1–V3** | PostgreSQL `17.8` (`HEROINE-EV`, `localhost:5432`) | **PASS** | `12` tables created, `3` Flyway rows (`success = t`), Hibernate `validate` passed |
| **Live PostgreSQL Health & Vehicle API** | Spring Boot `dev` + PostgreSQL `17.8` | **PASS** | `/actuator/health` `UP`, `/api/v1/vehicles` (3), `/pulse-s` (200), `/non-existent` (404) |
| **Live PostgreSQL CRUD & Restart Persistence** | `psql` + Spring Boot stop/restart | **PASS** | `CREATE -> STOP -> READ -> UPDATE -> DELETE` verified on `'crud-restart@heroine-ev.local'`; restarted backend `200 UP` |
| **DB Connection Failure Test** | Unreachable port `5439` | **PASS** | Predictable `FlywaySqlException` fail-fast; zero credential leakage |
| **Backend Unit & H2 Integration (`mvn -B clean test`)** | H2 `MODE=PostgreSQL` (`@ActiveProfiles("test")`) | **PASS (8/8)** | `HeroineEvIntegrationTest` (6), `CustomerCrudIntegrationTest` (1), `VehicleServiceUnitTest` (1) |
| **Frontend Regression** | Next.js 16 + Node test runner | **PASS** | `typecheck` (0), `lint` (0), `build` (54 routes), `integrity` + `api_client` (7/7), `e2e_routes` (41/41 HTTP 200) |
| **Testcontainers** | Docker Desktop | **NOT VERIFIED** | Docker daemon offline (`docker_engine` pipe unavailable) |
