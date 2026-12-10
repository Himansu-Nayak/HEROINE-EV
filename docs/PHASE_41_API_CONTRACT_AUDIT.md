# PHASE 41 — API CONTRACT AUDIT

- All 8 Next.js `/api/*` routes (`careers`, `newsletter`, `reservations`, `roadside`, `service-bookings`, `support`, `test-rides`, `warranty-claims`) use `src/lib/api/backend-proxy.ts`, validate via Zod, persist via Spring Boot (`201`), and return `503` when backend is offline (`0` `prototypeMode` markers).
- `src/lib/pricing/authoritative-catalog.ts` guards `Veloce Urban` (`₹1,14,900` vs `₹1,19,900`) as `PENDING_OWNER_CONFIRMATION`.
