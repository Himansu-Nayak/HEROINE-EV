# HEROINE-EV — Phase 36: Form Browser Tests

Executed via `tests/phase36_browser_e2e.mjs` (Playwright Chromium against `next start -p 3136`) and `tests/e2e_routes.mjs`:
- `/account/verify-email?token=...`: **PASS** (`?token=` read + URL scrubbed).
- `/account/reset-password?token=...`: **PASS** (`?token=` read + URL scrubbed + validation alert).
- `/account/login`, `/account/register`, `/account/forgot-password`: **PASS** (validation alerts + zero page errors).
- `/reserve`: **PASS** (fills `#res-name`, `#res-email`, `#res-phone`, consent; renders honest `role="alert"` when `:8080` backend is offline — never fakes success).
- `/ownership/service/book`: **PASS** (real browser form submission -> `POST /api/service-bookings` HTTP `200`, `ok: true`, `SVC-...` ticket ID).
- All 53 routes & Next.js prototype APIs (`/api/newsletter`, `/api/test-rides`, `/api/reservations`, `/api/support`, `/api/warranty-claims`, `/api/roadside`, `/api/careers`): **PASS** via `e2e_routes.mjs`.
