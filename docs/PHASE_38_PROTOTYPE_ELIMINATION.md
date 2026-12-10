# PHASE 38 — PROTOTYPE API ELIMINATION MATRIX

Shared server proxy: `src/lib/api/backend-proxy.ts` (`forwardToBackend`, `buildBackendErrorResponse`).  
Verification: `tests/phase38_pricing_and_proxy.test.mjs` (`0` occurrences of `prototypeMode` in `src/app/api/`), `tests/e2e_routes.mjs` (truthful `503` when backend offline), and `tests/phase37_fullstack_e2e.mjs` Step 10 (`201 Created` + PostgreSQL persistence).

| Route | Zod Schema | Spring Boot Endpoint | PostgreSQL Table | Offline Behavior | Online Full-Stack Test |
|---|---|---|---|---|---|
| `POST /api/reservations` | `reservationSchema` | `POST /api/v1/reservations` | `reservations` | `503` (`persisted: false`) | Tested via `/reserve` & proxy |
| `POST /api/test-rides` | `testRideSchema` | `POST /api/v1/test-rides` | `test_ride_bookings` | `503` (`persisted: false`) | Tested via `/test-ride/book` & `e2e_routes` (`503`) |
| `POST /api/careers` | `careerApplicationSchema` | `POST /api/v1/inquiries` | `crm_leads` | `503` (`persisted: false`) | `201` + `crm_leads` row verified |
| `POST /api/newsletter` | `newsletterSchema` | `POST /api/v1/inquiries` | `crm_leads` | `503` (`persisted: false`) | `201` + `crm_leads` row verified |
| `POST /api/roadside` | `roadsideSchema` | `POST /api/v1/inquiries` | `crm_leads` | `503` (`persisted: false`) | `201` + `crm_leads` row verified |
| `POST /api/service-bookings` | `serviceBookingSchema` | `POST /api/v1/inquiries` | `crm_leads` | `503` (`persisted: false`) | `201` + `crm_leads` row verified |
| `POST /api/support` | `supportTicketSchema` | `POST /api/v1/inquiries` | `crm_leads` | `503` (`persisted: false`) | `201` + `crm_leads` row verified |
| `POST /api/warranty-claims` | `warrantyClaimSchema` | `POST /api/v1/inquiries` | `crm_leads` | `503` (`persisted: false`) | `201` + `crm_leads` row verified |
