# PHASE 37 — ADMIN PORTAL & RBAC ACCEPTANCE

**Test Harness:** `tests/phase37_fullstack_e2e.mjs` + `Phase36SecurityRegressionTest.java`

## Observed Evidence
1. Authenticated `CUSTOMER` session requesting `GET /api/v1/admin/users` received **HTTP `403 Forbidden`** (enforced by `@PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN') and hasAuthority('ADMIN_USER_READ')")` in `AdminController.java`).
2. After granting `ADMIN` role in `user_roles` on isolated DB `heroine_p37_fullstack`, `GET /api/v1/admin/users` returned **HTTP `200 OK`**.
3. Playwright navigated to `/admin` with the authenticated `ADMIN` session without page errors or unexpected console errors.
4. `Phase36SecurityRegressionTest` additionally verifies `DEALER_ADMIN` privilege escalation prevention (`403` on platform admin endpoints) and `SUSPENDED` account reactivation blocking.

## Verdict
**PASS (RBAC & Admin UI Verified)**
