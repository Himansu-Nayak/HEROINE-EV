# HEROINE-EV — PHASE 14.1 LOCAL POSTGRESQL SETUP GUIDE

**Date:** 2026-12-01  
**Target Database:** `HEROINE-EV` on `localhost:5432` (`postgresql-x64-17`)

---

## 1. Configure Credentials Locally (Never Commit or Share in Chat)

Create `backend/.env` (already gitignored in `backend/.gitignore`) or set PowerShell session environment variables:

```powershell
$env:SPRING_PROFILES_ACTIVE = "dev"
$env:DB_HOST = "localhost"
$env:DB_PORT = "5432"
$env:DB_NAME = "HEROINE-EV"
$env:DB_USERNAME = "<your_postgres_user>"
$env:DB_PASSWORD = "<your_postgres_password>"
```

## 2. Inspect Existing Schema (Read-Only)

```powershell
& "C:\Program Files\PostgreSQL\17\bin\psql.exe" -h localhost -p 5432 -U $env:DB_USERNAME -d HEROINE-EV -c "\dt" -c "SELECT version();"
```

## 3. Take Mandatory Logical Backup Before First Migration

```powershell
& "C:\Program Files\PostgreSQL\17\bin\pg_dump.exe" -Fc -h localhost -p 5432 -U $env:DB_USERNAME -d HEROINE-EV -f HEROINE-EV-phase14-1-backup.dump
```
*(Note: `*.dump` is gitignored in `.gitignore`.)*

## 4. Start Backend & Verify Live PostgreSQL

```powershell
cd backend
mvn spring-boot:run
```
Verify:
- `GET http://localhost:8080/actuator/health` → `{"status":"UP",...}`
- `GET http://localhost:8080/api/v1/vehicles` → `200` with `Pulse S`, `Apex GT`, `Veloce Urban`
