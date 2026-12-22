# HEROINE-EV — Phase 36: Admin & RBAC Acceptance

- **Platform Admin Enforcement (`Phase36SecurityRegressionTest.dealerAdminCannotUpdatePlatformUserStatus`):**
  - Authenticated a `DEALER_ADMIN` user (`dealer.p36@heroine-ev.local`) via `POST /api/v1/auth/login`.
  - Attempted `PATCH /api/v1/admin/users/{id}/status` with valid session cookie + CSRF header -> **403 Forbidden** (`AdminController` `@PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN')...")`).
- **Full Admin CRM Lifecycle (`Phase18AdminOperationsIntegrationTest`):** Verified platform `ADMIN` operations, lead status updates, dealer updates, notification retry, and audit logs.
