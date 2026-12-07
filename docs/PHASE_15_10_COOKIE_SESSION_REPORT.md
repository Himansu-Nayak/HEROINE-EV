# HEROINE-EV — PHASE 15.10 COOKIE & SESSION REPORT

**Date:** 2026-12-01

## 1. Cookie Security Matrix (`HEROINE_SESSION`)

| Environment | HttpOnly | Secure | SameSite | Path | Max-Age | Result |
|---|---|---|---|---|---|---|
| **Local Dev (`dev` / `test`)** | `true` | `false` (`http://localhost`) | `Lax` | `/` | `7d` (`604800s`) | Verified (`Set-Cookie` in `MockMvc`) |
| **Production (`prod`)** | `true` | `true` (`application-prod.yml`) | `Lax` | `/` | `7d` | Verified in `application-prod.yml` |

## 2. Session Lifecycle Verification (`AuthSecurityIntegrationTest` & `SecurityVerificationTest`)
- **Logout (`POST /api/v1/auth/logout`):** Clears cookie (`Max-Age=0`) and sets `revokedAt`; reusing old cookie on `/api/v1/auth/me` returns **`401 UNAUTHORIZED`**.
- **Password Reset / Change:** Revokes all user sessions in PostgreSQL (`revokeAllForUser`); old session cookie returns **`401`**.
- **Admin Disable / Suspend:** Immediately revokes target user's sessions; target cookie returns **`401`**.
- **Frontend Storage:** Verified zero auth tokens in `localStorage` or `sessionStorage`.
