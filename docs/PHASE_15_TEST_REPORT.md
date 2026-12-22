# HEROINE-EV — PHASE 15 TEST REPORT

**Date:** 2026-12-01

| Suite | Command | Result |
|---|---|---|
| **Backend Unit & Security Integration** | `cd backend && mvn -B test` | **PASS (`13/13`)** (`AuthSecurityIntegrationTest` 3, `CustomerCrudIntegrationTest` 1, `HeroineEvIntegrationTest` 6, `PasswordPolicyAndTokenUnitTest` 2, `VehicleServiceUnitTest` 1) |
| **Isolated PostgreSQL `HEROINE-EV_TEST`** | `DB_NAME=HEROINE-EV_TEST mvn -B spring-boot:run` | **PASS** (Flyway `V1`–`V5` + `/actuator/health` `200 UP`) |
| **Live PostgreSQL `HEROINE-EV`** | `mvn -B spring-boot:run` + `psql` | **PASS** (Flyway `V1`–`V5` applied, `12` permissions, `/actuator/health` `200 UP`) |
| **Frontend Typecheck & Lint** | `npm run typecheck && npm run lint` | **PASS** (`0` errors) |
| **Frontend Build** | `npm run build` | **PASS** (`58` routes) |
| **Frontend Unit & API Client** | `node --test tests/integrity.test.mjs tests/api_client.test.mjs` | **PASS (`7/7`)** |
| **Frontend E2E Routes** | `node tests/e2e_routes.mjs` | **PASS (`41/41` HTTP 200)** |
