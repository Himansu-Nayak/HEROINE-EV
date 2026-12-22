# PHASE 35 — SECURITY AUDIT

| Finding ID | Severity | Affected Area | Evidence & Control | Status |
|---|---|---|---|---|
| **P35-SEC-01** | **HIGH** | `package.json` (`zod`) | `main` had `zod@3.25.76` (`GHSA-mrhx-c7xc-m3w5`); PR #1 branch uses `zod@^4.6.7`. `npm audit --omit=dev --audit-level=high` returns `0` vulnerabilities. | **VERIFIED** |
| **P35-SEC-02** | **HIGH** | `AdminController.java` | Platform admin endpoints enforce `hasAnyRole('ADMIN','SUPER_ADMIN')` and specific `ADMIN_*` authorities; `CUSTOMER` returns `403`, `ADMIN` returns `200`. | **VERIFIED** |
| **P35-SEC-03** | **HIGH** | `AuthService.java`, `verify-email`, `reset-password` | Tokens hashed with SHA-256, single-use consumed; password reset invalidates all unused reset tokens and revokes active sessions (`401` confirmed); frontend strips `?token=` via `window.history.replaceState`. | **VERIFIED** |
| **P35-SEC-04** | **MEDIUM** | `application.yml`, `WebCorsConfig.java` | `SPRING_PROFILES_ACTIVE` defaults to `prod`; `cookie-secure: true` in `application-prod.yml`; CORS restricted to `APP_CORS_ALLOWED_ORIGINS`. | **VERIFIED** |
| **P35-SEC-05** | **HIGH** | Payments & Live Messaging | Payment collection disabled; Resend/SMS live credentials absent locally; no production secrets in repo. | **BLOCKED (OWNER_APPROVAL_REQUIRED)** |
