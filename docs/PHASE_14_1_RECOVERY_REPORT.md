# HEROINE-EV — PHASE 14.1 RECOVERY REPORT

**Date:** 2026-12-01  
**Branch:** `main`  
**PostgreSQL Services Detected:**
- `postgresql-x64-17` (Service PID `4204`, Server PID `5552`, **listening on port `5432`**, `pg_isready`: accepting connections)
- `postgresql-x64-18` (Service PID `4236`, Server PID `5792`, **listening on port `5433`**)

**Credential & Config State:**
- No `.env`, `.env.local`, `backend/.env`, `PGPASSWORD`, `DB_PASSWORD`, or `DATABASE_URL` found.
- `%APPDATA%\postgresql\pgpass.conf` does not exist.
- Non-interactive `psql -w` returned `fe_sendauth: no password supplied` on both `5432` and `5433`.
- All Phase 14 backend (`backend/`), Flyway `V1`–`V3`, frontend (`src/lib/api/`), and `docs/` files are preserved intact.
