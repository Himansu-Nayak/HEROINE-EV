# HEROINE-EV — PHASE 14 SECURITY REPORT

**Date:** 2026-12-01

- **Secrets & Environment Protection:** No `.env` files, passwords, tokens, or DB connection strings committed (`backend/.env` is gitignored; `backend/.env.example` and `.env.example` contain placeholders only). `NEXT_PUBLIC_API_BASE_URL` exposes only the public API base URL.
- **CORS:** `WebCorsConfig.java` enforces explicit `APP_CORS_ALLOWED_ORIGINS` (`http://localhost:3000`); wildcard `*` is never used; verified `200` for allowed origin and `403` for unauthorized origin in `HeroineEvIntegrationTest`.
- **Error & Stack Trace Hygiene:** `server.error.include-stacktrace: never` + `GlobalExceptionHandler` prevent SQL, stack trace, or path leakage.
- **Actuator & Swagger Protection:** Actuator exposes only `health` (`show-details: never` in base/prod); Swagger UI is disabled in `application-prod.yml`.
- **Database & Migration Safety:** `hibernate.ddl-auto: validate` + forward-only Flyway migrations; parameterized JPA queries prevent SQL injection.
- **Frontend Dependencies:** `npm audit` = `0` vulnerabilities.
