# PHASE 40 — FAILURE INJECTION REPORT

Verified locally:
- **Backend Unavailable (`ECONNREFUSED`)** on `/api/newsletter` & `/api/test-rides` → HTTP `503` `{ ok: false, persisted: false }` (`tests/e2e_routes.mjs`).
- **Invalid Payloads** → HTTP `400` Zod validation error.
- **Concurrent Duplicate Reservations (5x)** → `1x 201`, `4x 409`, `1` PostgreSQL row (`Step 11`).
- **Concurrent Duplicate Test Rides (5x)** → `1x 201`, `4x 409`, `1` PostgreSQL row (`Step 12`).
- **Revoked Session After Password Reset** → HTTP `401` on `/api/v1/auth/me` (`Step 4`).
- **Replayed Password Reset Token** → Rejected (`[role="alert"]`, `Step 4`).
- **Cross-Customer BOLA/IDOR & Admin RBAC** → Customer B sees `0` Customer A reservations and receives `403` on `/api/v1/admin/users` (`Step 13`).
