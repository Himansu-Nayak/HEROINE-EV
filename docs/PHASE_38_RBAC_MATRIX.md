# PHASE 38 — RBAC PERMISSION MATRIX

| Role | Self Profile (`/api/v1/account/*`) | Public Submissions (`/reservations`, `/test-rides`, `/inquiries`) | Platform Admin (`/api/v1/admin/users`) | Verification Evidence |
|---|---|---|---|---|
| **Anonymous** | `401 Unauthorized` | `201 Created` (rate-limited) | `401 Unauthorized` | `phase37_fullstack_e2e.mjs` + `AuthSecurityIntegrationTest` |
| **CUSTOMER** | `200 OK` | `201 Created` | `403 Forbidden` | `phase37_fullstack_e2e.mjs` Step 8 (`403`) |
| **DEALER_ADMIN** | `200 OK` | `201 Created` | `403 Forbidden` (platform admin endpoints blocked) | `Phase36SecurityRegressionTest` |
| **ADMIN / SUPER_ADMIN** | `200 OK` | `201 Created` | `200 OK` | `phase37_fullstack_e2e.mjs` Step 8 (`200`) |
