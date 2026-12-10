# PHASE 42 — API CONTRACT REPORT

All 8 Next.js `/api/*` routes (`careers`, `newsletter`, `reservations`, `roadside`, `service-bookings`, `support`, `test-rides`, `warranty-claims`) use `src/lib/api/backend-proxy.ts`, validate via Zod (`400`), persist via Spring Boot (`201`, `persisted: true`), and return `503` (`persisted: false`) when backend is offline (`0` `prototypeMode` markers).
