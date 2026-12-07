# HEROINE-EV — PHASE 15.10 INDEPENDENT SECURITY AUDIT

**Date:** 2026-12-01  
**Scope:** Independent code, configuration, database, and runtime verification of Phase 15 authentication, authorization, session, CSRF, token, rate-limit, and frontend security controls.

| ID | Severity | Finding | Status |
|---|---|---|---|
| **F-01** | **High** | `SecurityConfig` disabled CSRF without registering `CsrfHeaderFilter` (`X-Requested-With` + `Origin`) | **FIXED & VERIFIED** (`CsrfHeaderFilter.java` + `SecurityVerificationTest`) |
| **F-02** | **High** | `application-prod.yml` omitted `app.security.cookie-secure: true` | **FIXED & VERIFIED** (`application-prod.yml`) |
| **F-03** | **High** | `DevEmailService` lacked `@Profile({"dev", "test"})`, risking in-memory token capture in `prod` | **FIXED & VERIFIED** (`DevEmailService` scoped to `dev`/`test`; `ProdEmailService` fail-safe added) |
| **F-04** | **Medium** | `AdminController.updateStatus` allowed an admin to disable their own account | **FIXED & VERIFIED** (`id.equals(principal.userId())` rejected `400`) |
| **F-05** | **Medium** | `verifyEmail` / `resetPassword` checked `usedAt` in memory before save (TOCTOU race risk) | **FIXED & VERIFIED** (`markUsedIfValid` atomic `UPDATE` queries) |
| **F-06** | **Medium** | `AuthController.extractClientIp` trusted `X-Forwarded-For` unconditionally | **FIXED & VERIFIED** (`app.security.trust-forwarded-headers: false` default) |
| **F-07** | **Low** | `login/page.tsx` `next.startsWith('/account')` could match `/account@evil.com` | **FIXED & VERIFIED** (strict regex `^\/account\/[a-zA-Z0-9/_-]*$`) |
| **F-08** | **Info / Prod** | `RateLimiterService` is in-memory (single-instance only, not distributed Redis) | **DOCUMENTED** (non-blocking for single-instance dev; Redis required for multi-node prod) |
| **F-09** | **Info / Prod** | No production SMTP/SES email adapter configured yet (`ProdEmailService` fails safely) | **DOCUMENTED** (Phase 16+ integration) |
