# PHASE 40 — CUSTOMER JOURNEY AUDIT

Verified via `tests/phase37_fullstack_e2e.mjs` (Playwright Chromium → Next.js → Spring Boot → PostgreSQL 17 → Local SMTP Sink):
- Registration → `VERIFY_EMAIL` link → `?token=` scrubbed → `ACTIVE|true` in `users` → `1` `WELCOME_EMAIL` `DELIVERED`.
- Login (`HttpOnly` cookie) → Forgot Password → `PASSWORD_RESET` link → prior session `401` revoked → token replay rejected → new password succeeds.
- `/reserve` (`HELD` + duplicate conflict), `/test-ride/book` (`test_ride_bookings`), `/contact/inquiry` (`crm_leads`), and all 6 `/api/*` proxies (`crm_leads`).
- Cross-customer BOLA/IDOR isolation & Admin RBAC (`403` rider / `200` admin).
- 11-viewport (`320px`–`1920px`) responsive matrix (`<= 2px` overflow, `0` page errors, `0` unexpected console errors).
