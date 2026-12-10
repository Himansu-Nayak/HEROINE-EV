# PHASE 38 — FULL-STACK INTEGRATION MAP

```
Browser (Playwright / Consumer)
  ├─► Direct API Client (src/lib/api/client.ts, credentials: include)
  │     ├─► POST /api/v1/auth/*            (AuthController → PostgreSQL users/auth_sessions/tokens)
  │     ├─► POST /api/v1/reservations      (ReservationController → PostgreSQL reservations)
  │     ├─► POST /api/v1/test-rides        (TestRideController → PostgreSQL test_ride_bookings)
  │     ├─► POST /api/v1/inquiries         (InquiryController → PostgreSQL crm_leads)
  │     └─► GET  /api/v1/admin/users       (AdminController @PreAuthorize → RBAC 403/200)
  │
  └─► Next.js App Router Proxy (src/lib/api/backend-proxy.ts, ZERO prototypeMode)
        ├─► POST /api/reservations         ─► POST /api/v1/reservations
        ├─► POST /api/test-rides           ─► POST /api/v1/test-rides
        ├─► POST /api/careers              ─► POST /api/v1/inquiries ([CAREERS])
        ├─► POST /api/newsletter           ─► POST /api/v1/inquiries ([NEWSLETTER])
        ├─► POST /api/support              ─► POST /api/v1/inquiries ([SUPPORT])
        ├─► POST /api/service-bookings     ─► POST /api/v1/inquiries ([SERVICE_BOOKING])
        ├─► POST /api/warranty-claims      ─► POST /api/v1/inquiries ([WARRANTY_CLAIM])
        └─► POST /api/roadside             ─► POST /api/v1/inquiries ([ROADSIDE_SOS])
              └─► Offline / Unreachable Backend ─► HTTP 503 { ok: false, persisted: false }
```
