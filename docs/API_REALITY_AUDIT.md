# HEROINE-EV — API REALITY AUDIT (PHASE 13G)

**Date:** 2026-12-01  
**Audit Scope:** All 8 Next.js Route Handlers under `src/app/api/*/route.ts` and `src/lib/validation.ts`.

---

## 1. Live Endpoint Verification Results

All 8 endpoints were tested live against `http://localhost:3000` on `2026-12-01`:

| Endpoint | Invalid Payload | Valid Payload | `prototypeMode` | Generated ID Sample |
|---|---|---|---|---|
| `POST /api/newsletter` | `400` | `200` | `true` | `subscribedAt` timestamp |
| `POST /api/test-rides` | `400` | `200` | `true` | `HRN-489-PUL` |
| `POST /api/service-bookings` | `400` | `200` | `true` | `SVC-20441` |
| `POST /api/warranty-claims` | `400` | `200` | `true` | `WRN-2737` |
| `POST /api/roadside` | `400` | `200` | `true` | `SOS-6142` |
| `POST /api/support` | `400` | `200` | `true` | `SUP-50479` |
| `POST /api/careers` | `400` | `200` | `true` | `ATS-25421` |
| `POST /api/reservations` | `400` | `200` | `true` | `RES-728207` |

---

## 2. Prototype vs. Production Reality Assessment

| Dimension | Current Prototype Behaviour | Production Requirement |
|---|---|---|
| **Input Validation** | **Real:** Strict Zod schema validation (`src/lib/validation.ts`) with Indian mobile regex (`phoneRegex`) and email/length constraints | Keep + add server-side sanitization & file-type checks for uploads |
| **Database Persistence** | **None:** Payloads are validated and discarded; nothing is written to a DB | PostgreSQL / Prisma or managed DB with transactional writes |
| **ID Generation** | **Random:** `Math.random()` 3–6 digit IDs (`HRN-`, `SVC-`, `RES-`, etc.) — collision-prone | Database sequences / UUIDs / cryptographically random tokens |
| **Notifications (Email/SMS)** | **None:** Returns notice stating external service is not connected | Transactional email (SES/Resend) + SMS/WhatsApp OTP & confirmations |
| **Duplicate Handling** | **None:** Repeated identical POSTs generate new IDs | Idempotency keys + unique constraints (e.g., newsletter email, double-booked slot) |
| **Rate Limiting & Abuse Protection** | **None:** Unlimited POSTs accepted per IP | Redis/Upstash rate limiting + Turnstile/CAPTCHA on public forms |
| **Logging & Audit Trail** | **None:** No structured request logging or PII redaction | Structured observability (OpenTelemetry/Datadog) with PII masking |
| **Data Exposure** | **Echoes Request Data:** `/api/test-rides`, `/api/service-bookings`, `/api/warranty-claims`, `/api/roadside`, `/api/reservations` echo `...parsed.data` in response JSON | Return minimal confirmation DTOs; never echo unauthenticated PII unnecessarily |
