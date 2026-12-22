# HEROINE-EV — PHASE 14 TEST REPORT

**Date:** 2026-12-01

## 1. Backend Tests (`cd backend && mvn -B test`)
- **Result:** **PASS** (`Tests run: 7, Failures: 0, Errors: 0, Skipped: 0`, `BUILD SUCCESS`)
- `HeroineEvIntegrationTest` (6 tests, `@SpringBootTest` + `MockMvc` + H2 `MODE=PostgreSQL` + Flyway):
  - `actuatorHealthIsUp` (`200 UP`)
  - `listVehiclesReturnsSeededCatalogWithRequestId` (`200`, 3 vehicles, `X-Request-ID`)
  - `getPulseSReturnsVariantsAndSpecs` (`200`, 2 variants, 2 specs)
  - `getUnknownVehicleReturnsStandardized404WithoutStackTrace` (`404 NOT_FOUND`)
  - `corsAllowsFrontendOriginAndRejectsUnknownOrigin` (`200` for `http://localhost:3000`, `403` for `https://evil.example.com`)
  - `openApiSpecIsAvailableInTestProfile` (`200 /v3/api-docs`)
- `VehicleServiceUnitTest` (1 test): `ResourceNotFoundException` on missing slug.
- **Limitation:** Docker daemon was offline (`docker_engine` pipe unavailable) and `HEROINE-EV` DB credentials were not set, so Testcontainers / live PostgreSQL execution could not run in this session.

## 2. Frontend API Client Tests (`node --test tests/api_client.test.mjs`)
- **Result:** **PASS** (`4/4` tests passed: `getApiBaseUrl`, success envelope + `X-Request-ID`, standardized error mapping, invalid JSON / network error / timeout).
