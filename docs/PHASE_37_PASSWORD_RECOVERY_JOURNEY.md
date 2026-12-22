# PHASE 37 — PASSWORD RECOVERY JOURNEY ACCEPTANCE

**Test Harness:** `tests/phase37_fullstack_e2e.mjs`

## Executed Steps & Observed Evidence
1. Active session cookie (`cookie1`) confirmed valid (`GET /api/v1/auth/me` → `200`).
2. Requested password reset on `/account/forgot-password` for the synthetic rider.
3. `ProdEmailService` dispatched a real `PASSWORD_RESET` `MimeMessage` to `127.0.0.1:2525` containing `http://localhost:3000/account/reset-password?token=<token>`.
4. Playwright opened the exact captured reset URL; `window.history.replaceState` stripped `?token=` from browser URL history (`search === ''`).
5. Submitted new password; UI displayed `"Password updated and all active sessions revoked"`.
6. Prior session cookie (`cookie1`) returned `401` on `/api/v1/auth/me` (all sessions revoked).
7. Re-opening the same reset URL and attempting reuse failed (`[role="alert"]` displayed).
8. Subsequent login on `/account/login` with the new password succeeded and redirected to `/account`.

## Verdict
**PASS (Full-Stack Verified)**
