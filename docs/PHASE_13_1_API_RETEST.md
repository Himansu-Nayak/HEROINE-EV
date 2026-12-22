# HEROINE-EV — PHASE 13.1 API RETEST (TASK E)

**Date:** 2026-12-01  
**Target:** All 8 `POST /api/*` routes after `zod@4.6.7+` upgrade (`src/lib/validation.ts`)

---

| Endpoint | Invalid Payload | Valid Payload | `prototypeMode` | Persistence / Rate Limit / Notifications |
|---|---|---|---|---|
| `POST /api/newsletter` | `400` | `200` | `true` | None (prototype) |
| `POST /api/test-rides` | `400` | `200` (`HRN-427-PUL`) | `true` | None (prototype) |
| `POST /api/service-bookings` | `400` | `200` (`SVC-49935`) | `true` | None (prototype) |
| `POST /api/warranty-claims` | `400` | `200` (`WRN-5399`) | `true` | None (prototype) |
| `POST /api/roadside` | `400` | `200` (`SOS-8422`) | `true` | None (prototype) |
| `POST /api/support` | `400` | `200` (`SUP-96839`) | `true` | None (prototype) |
| `POST /api/careers` | `400` | `200` (`ATS-39151`) | `true` | None (prototype) |
| `POST /api/reservations` | `400` | `200` (`RES-394527`) | `true` | None (prototype) |

Redirects verified live:
- `/compare` → `307` `/vehicles/compare`
- `/savings-calculator` → `307` `/charging/calculator`
