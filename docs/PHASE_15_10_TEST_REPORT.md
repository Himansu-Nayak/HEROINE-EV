# HEROINE-EV — PHASE 15.10 TEST REPORT

**Date:** 2026-12-01

| Suite | Command | Result |
|---|---|---|
| **Backend Unit, Auth & Security (`16/16`)** | `cd backend && mvn -B clean test` | **PASS** (`AuthSecurityIntegrationTest` 3, `SecurityVerificationTest` 3, `CustomerCrudIntegrationTest` 1, `HeroineEvIntegrationTest` 6, `PasswordPolicyAndTokenUnitTest` 2, `VehicleServiceUnitTest` 1) |
| **Live PostgreSQL `HEROINE-EV` Backend** | `mvn -B spring-boot:run` | **PASS** (Flyway `V1`–`V5`, `/actuator/health` `200 UP`) |
| **Frontend Typecheck & Lint** | `npm run typecheck && npm run lint` | **PASS** (`0` errors) |
| **Frontend Build** | `npm run build` | **PASS** (`58` routes) |
| **Frontend Unit & API Client** | `node --test tests/integrity.test.mjs tests/api_client.test.mjs` | **PASS** (`7/7`) |
| **Frontend E2E Routes** | `node tests/e2e_routes.mjs` | **PASS** (`41/41` HTTP 200) |
