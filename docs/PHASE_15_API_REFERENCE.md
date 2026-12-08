# HEROINE-EV — PHASE 15 API REFERENCE

**Base URL:** `http://localhost:8080/api/v1`

| Method | Endpoint | Auth | Authority / Role | Purpose |
|---|---|---|---|---|
| `POST` | `/auth/register` | Public | — | Register customer (`CUSTOMER` role only), issue verification token |
| `POST` | `/auth/verify-email` | Public | — | Single-use email verification (`PENDING_VERIFICATION` → `ACTIVE`) |
| `POST` | `/auth/resend-verification` | Public | — | Throttled verification resend (anti-enumeration response) |
| `POST` | `/auth/login` | Public | — | Email + password auth, sets `HttpOnly` `HEROINE_SESSION` cookie |
| `POST` | `/auth/logout` | Public | — | Revokes current session & clears cookie |
| `POST` | `/auth/logout-all` | Cookie | Authenticated | Revokes all active sessions for current user |
| `POST` | `/auth/forgot-password` | Public | — | Generic anti-enumeration reset request |
| `POST` | `/auth/reset-password` | Public | — | Single-use reset token + revokes all sessions |
| `GET` | `/auth/me` | Cookie | Authenticated | Current `AuthUserView` |
| `GET` | `/auth/sessions` | Cookie | Authenticated | List active sessions for current user |
| `GET` | `/account/profile` | Cookie | `CUSTOMER_PROFILE_READ` | Read own customer profile |
| `PUT` | `/account/profile` | Cookie | `CUSTOMER_PROFILE_UPDATE` | Update own profile & preferred city |
| `PUT` | `/account/password` | Cookie | `USER_UPDATE_SELF` | Change password & revoke all sessions |
| `GET` | `/admin/users` | Cookie | `ROLE_ADMIN` + `ADMIN_USER_READ` | List all users |
| `PATCH` | `/admin/users/{id}/status` | Cookie | `ROLE_ADMIN` + `ADMIN_USER_UPDATE` | Update user status & revoke sessions on disable |
| `GET` | `/admin/audit-logs` | Cookie | `ROLE_ADMIN` + `ADMIN_AUDIT_READ` | Latest 50 audit log entries |
