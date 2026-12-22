# PHASE 38 — FAILURE INJECTION REPORT

| Failure Scenario | Test / Harness | Observed Outcome | Verdict |
|---|---|---|---|
| **Backend Unavailable (`ECONNREFUSED`) on `/api/newsletter` & `/api/test-rides`** | `node tests/e2e_routes.mjs` | Both returned **HTTP `503`** with `{ ok: false, persisted: false }` (never fake `200`). | **PASS** |
| **Invalid Input Payloads** | `node tests/e2e_routes.mjs` | Zod validation returned **HTTP `400`**. | **PASS** |
| **Duplicate Active Vehicle Reservation** | `tests/phase37_fullstack_e2e.mjs` (Step 5) | UI displayed `[role="alert"]`; PostgreSQL kept exactly `1` reservation row. | **PASS** |
| **Revoked / Expired Session After Password Reset** | `tests/phase37_fullstack_e2e.mjs` (Step 4) | Prior `HttpOnly` cookie returned **HTTP `401`** on `/api/v1/auth/me`. | **PASS** |
| **Replayed Password Reset Token** | `tests/phase37_fullstack_e2e.mjs` (Step 4) | UI displayed `[role="alert"]`; token rejected after first use. | **PASS** |
| **Unauthorized Customer Access to Admin Endpoint** | `tests/phase37_fullstack_e2e.mjs` (Step 8) | `GET /api/v1/admin/users` returned **HTTP `403`**. | **PASS** |
| **Price Mismatch Between Backend V3 & Static Frontend** | `tests/phase38_pricing_and_proxy.test.mjs` | `reconcileVehiclePricing('veloce-urban')` returned `PENDING_OWNER_CONFIRMATION`. | **PASS** |
