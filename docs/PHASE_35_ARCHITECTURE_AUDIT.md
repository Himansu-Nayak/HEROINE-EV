# PHASE 35 — ARCHITECTURE AUDIT

## 1. Frontend (`Next.js 16.4.6` + `React 19` + `Tailwind CSS v4`)
- **Routes:** 70 static/dynamic build routes (`npm run build`), 53 public/consumer/account/admin routes verified HTTP `200` via `tests/e2e_routes.mjs`.
- **Design Tokens (`src/app/globals.css`):** Architectural Onyx `#111111`, Deep Ground `#0E0E0E`, Crisp White `#FFFFFF`, Heroine Pink `#F04491`, Kinetic Electric Green `#16A66A`, Space Grotesk / Geist / JetBrains Mono.
- **API Client (`src/lib/api/client.ts` & `configuration.ts`):** Defaults to `http://localhost:8080/api/v1` (or `NEXT_PUBLIC_API_BASE_URL`), `credentials: 'include'`, sends `X-Request-ID` and `X-Requested-With: 'HEROINE-EV'`.

## 2. Backend (`Java 21` + `Spring Boot 3.4.3` + `PostgreSQL 17` + `Flyway`)
- **Modules:** `identity` (`AuthController`, `AuthService`), `admin` (`AdminController`, `AdminBusinessController`), `reservation`, `testride`, `crm`, `dealer`, `vehicle`, `customer`, `notification` (`ProdEmailService`, `NotificationWorker`, `EmailNotificationProvider`, `NotificationWebhookController`).
- **Database:** `V1`–`V9` on PR #1 (`22` tables); `V1`–`V13` on stacked branches (`46` tables verified on PostgreSQL 17).
