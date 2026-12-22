# PHASE 38 — CONTROLLER AUDIT

| Controller | Base Path | Auth / RBAC Enforcement | Verified Behavior |
|---|---|---|---|
| `AuthController` | `/api/v1/auth` | Public + `@AuthenticationPrincipal` on `/me`, `/logout` | Register, verify-email, login (`HttpOnly`), forgot/reset password, session revocation. |
| `AccountController` | `/api/v1/account` | `@PreAuthorize("hasAuthority('CUSTOMER_PROFILE_READ'/'UPDATE'/'USER_UPDATE_SELF')")` | Profile read/update, self-service password change. |
| `ReservationController` | `/api/v1/reservations`, `/api/v1/account/reservations` | Public hold create + `CUSTOMER_PROFILE_READ` on `/account/reservations` | `201 Created`, `409 Conflict` on duplicate, `403`/`401` on unauthorized `/account/*`. |
| `TestRideController` | `/api/v1/test-rides`, `/api/v1/account/test-rides` | Public schedule + `CUSTOMER_PROFILE_READ` on `/account/test-rides` | `201 Created`, 40-bit `SecureRandom` passCode (`HRN-<hex>-<prefix>`). |
| `InquiryController` | `/api/v1/inquiries` | Public + optional principal | `201 Created` → `crm_leads` + `notification_events` + `audit_logs`. |
| `AdminController` | `/api/v1/admin` | `@PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN') and hasAuthority('ADMIN_USER_*')")` | `403` for `CUSTOMER`/`DEALER_ADMIN`, `200` for `ADMIN`. |
