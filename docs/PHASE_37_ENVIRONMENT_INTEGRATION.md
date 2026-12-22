# PHASE 37 — ENVIRONMENT & FULL-STACK INTEGRATION AUDIT

**Branch:** `feat/heroine-pr1-security-functional-remediation`  
**Base Commit:** `7d2e189a3fd245c955a7da315293fb7edef2482b`  
**Date:** 2026-12-09  

## 1. Frontend ↔ Backend Connection Architecture
- **Frontend API Base URL (`src/lib/api/configuration.ts`):** `getApiBaseUrl()` resolves `NEXT_PUBLIC_API_BASE_URL` or defaults to `http://localhost:8080/api/v1`.
- **Client Transport (`src/lib/api/client.ts`):** Sends `credentials: 'include'`, `X-Request-ID`, and `X-Requested-With: 'HEROINE-EV'`.
- **CORS (`backend/src/main/java/com/heroine/ev/common/config/WebCorsConfig.java`):** Configured via `app.cors.allowed-origins` (`APP_CORS_ALLOWED_ORIGINS`, defaulting to `http://localhost:3000`), `allowCredentials(true)`, allowing `GET, POST, PUT, PATCH, DELETE, OPTIONS` and headers `Content-Type, Authorization, X-Request-ID, X-Requested-With`.
- **Why Phase 36 Reservation Browser Test Saw Offline Backend:** `tests/phase36_browser_e2e.mjs` only started `next start` without booting the Spring Boot backend or PostgreSQL 17.
- **Phase 37 Isolated Full-Stack Topology:**
  - **PostgreSQL 17:** `127.0.0.1:5432`, ephemeral isolated database `heroine_p37_fullstack` (dropped after verification).
  - **Spring Boot Backend:** `http://localhost:8080`, `SPRING_PROFILES_ACTIVE=prod` with `--app.security.cookie-secure=false` for local HTTP cookie verification, `--spring.mail.host=127.0.0.1`, `--spring.mail.port=2525`, `--app.notifications.email.from=noreply@heroineev.com`, `--app.site-url=http://localhost:3000`, `--app.notifications.worker-delay-ms=1000`.
  - **Next.js Frontend:** `http://localhost:3000` (`next start -p 3000 -H localhost`).
  - **Controlled Local SMTP Sink:** Node `net.createServer` listening on `127.0.0.1:2525`, capturing real `MimeMessage` deliveries from `ProdEmailService` and `EmailNotificationProvider`.

## 2. Result
**VERIFIED** — Browser → Next.js → Spring Boot → PostgreSQL 17 → NotificationWorker → Local SMTP Sink operated end-to-end with zero unexpected errors.
