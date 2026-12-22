# HEROINE-EV — Backend Deployment QA Report

**Release:** `v1.0.0-rc1` (`a487139`)  
**Service:** `heroine-ev-backend.service` (`User=heroine-ev`, `MemoryMax=768M`, `NoNewPrivileges=true`, `PrivateTmp=true`)  
**Environment File:** `/opt/heroine-ev/shared/backend.env` (`root:root`, `0600`, loaded via systemd `EnvironmentFile=`)

---

## 1. Build & Test Verification

- `mvn test`: **24/24 passed** (`0` failures, `0` errors, `0` skipped).
- `mvn -B -DskipTests package`: **BUILD SUCCESS** (`heroine-ev-backend-0.1.0-SNAPSHOT.jar`).

## 2. Runtime & Security Verification

- **Binding:** `ss -tlnp` confirms `[::ffff:127.0.0.1]:8083` only (not bound to `0.0.0.0`, blocked externally by UFW).
- **Health:** `GET http://127.0.0.1:8083/actuator/health` → `200 OK` (`{"status":"UP"}`).
- **Actuator Exposure via Nginx:** `GET http://127.0.0.1/actuator/health` (`Host: heroineev.com`) → `404` (not exposed publicly).
- **API Smoke Tests:**
  - `GET http://127.0.0.1:8083/api/v1/vehicles` → `200 OK` (returns `Veloce Urban`, `Pulse S`, `Apex GT`).
  - `GET http://127.0.0.1:8083/api/v1/dealers` → `200 OK` (returns `HEROINE Space Indiranagar`, `HEROINE Studio Koramangala`, etc.).
- **Email & Payment Status:**
  - `ProdEmailService` updated to log safe metadata (`type` only, no PII) when SMTP is unconfigured (`DISABLED/UNCONFIGURED`).
  - No payment gateway credentials configured (`NOT READY` for financial transactions; non-payment `HELD` reservations active).
