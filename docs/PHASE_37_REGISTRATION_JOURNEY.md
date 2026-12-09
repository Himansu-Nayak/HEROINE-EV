# PHASE 37 — CUSTOMER REGISTRATION JOURNEY ACCEPTANCE

**Test Harness:** `tests/phase37_fullstack_e2e.mjs` (Playwright Chromium + Spring Boot + PostgreSQL 17 + Local SMTP Sink)

## Executed Steps & Observed Evidence
1. Navigated to `/account/register` and submitted synthetic rider (`Phase37 Rider`, `p37.rider.<ts>@example.com`).
2. UI displayed `"Verification Pending"`.
3. `ProdEmailService` dispatched a real `VERIFY_EMAIL` `MimeMessage` to the controlled SMTP sink (`127.0.0.1:2525`) containing `http://localhost:3000/account/verify-email?token=<token>`.
4. Playwright opened the exact captured verification URL.
5. `verify-email` page stripped `?token=` via `window.history.replaceState` (`new URL(page.url()).search === ''`) and displayed `"Email verified successfully"`.
6. PostgreSQL verification on `users`: `status = 'ACTIVE'`, `email_verified = true` (`ACTIVE|true`).
7. `NotificationWorker` claimed and delivered `WELCOME_EMAIL` via `EmailNotificationProvider` to the SMTP sink; PostgreSQL `notification_events` recorded `status = 'DELIVERED'` with count `1` (idempotent, no duplicates).

## Verdict
**PASS (Full-Stack Verified)**
