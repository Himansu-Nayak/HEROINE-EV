# HEROINE-EV — PHASE 15.10 RBAC & IDOR REPORT

**Date:** 2026-12-01

- **Public Registration Privilege Escalation (`SecurityVerificationTest`):** Submitting `"roles":["ADMIN","ROLE_SUPER_ADMIN"]`, `"status":"ACTIVE"`, `"emailVerified":true` in `POST /api/v1/auth/register` is ignored; backend creates `PENDING_VERIFICATION`, `emailVerified=false`, and assigns `CUSTOMER` role only.
- **Unauthenticated Access:** `GET /api/v1/account/profile` and `GET /api/v1/admin/users` → **`401 UNAUTHORIZED`**.
- **Customer → Admin Endpoint:** `GET /api/v1/admin/users` with `CUSTOMER` cookie → **`403 FORBIDDEN`**.
- **Admin → Admin Endpoint:** `GET /api/v1/admin/users` with `ADMIN` cookie → **`200 OK`**.
- **Admin Self-Disable Safeguard:** `PATCH /api/v1/admin/users/{selfId}/status` (`DISABLED`) → **`400 BAD_REQUEST`**.
- **IDOR Prevention:** `AccountController` & `AuthController` (`/account/profile`, `/account/password`, `/auth/me`, `/auth/sessions`, `/auth/logout-all`) derive identity strictly from `@AuthenticationPrincipal HeroinePrincipal` (`principal.userId()`), ignoring any client-supplied IDs.
