# PHASE 38 — API CONTRACT & FRONTEND INTEGRATION AUDIT

- **Frontend Client (`src/lib/api/client.ts`):** Sends `credentials: 'include'`, `X-Request-ID`, and `X-Requested-With: 'HEROINE-EV'` to `getApiBaseUrl()`.
- **Eliminated Prototype Next.js Routes (`src/app/api/*`):** All 8 routes (`careers`, `newsletter`, `reservations`, `roadside`, `service-bookings`, `support`, `test-rides`, `warranty-claims`) share `src/lib/api/backend-proxy.ts`, validate via Zod, persist to Spring Boot + PostgreSQL (`201`), and return truthful `503` (`persisted: false`) when backend is offline.
- **Pricing Authority (`src/lib/pricing/authoritative-catalog.ts`):** Prevents silent price drift between `V3` (`114900` for Veloce Urban) and `src/data/vehicles.ts` (`119900`), flagging `PENDING_OWNER_CONFIRMATION`.
