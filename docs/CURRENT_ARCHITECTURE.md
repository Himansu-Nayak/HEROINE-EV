# HEROINE-EV — Current Architecture & Existing Features (Phase 0)

## 1. Application Architecture
- **Route Groups (`src/app/`):**
  - `(consumer)`: Public marketing, vehicle showcase, pricing/EMI, test-ride booking & pass, reservation, dealer locator, savings calculator, legal/company pages.
  - `(dashboard)`: Customer account portal (`/account`, `/account/login`, `/account/register`, `/account/bookings`, `/account/garage`, `/account/service`, `/account/settings`, password/email verification flows).
  - `(admin)`: Protected CRM & operations dashboard (`/admin/dashboard`, `/admin/crm/leads`, `/admin/dealers`, `/admin/test-rides`, `/admin/reservations`, `/admin/notifications`, `/admin/reports`, `/admin/settings`).
  - `api/`: Legacy prototype Next.js route handlers (unused when `NEXT_PUBLIC_PROTOTYPE_MODE=false`; Nginx routes `/api/v1/*` to Spring Boot).
- **API Client (`src/lib/api/`):** Typed client (`client.ts`, `endpoints/auth.ts`, `account.ts`, `vehicles.ts`, `business.ts`, `admin.ts`) with `X-Request-ID` tracing and `ApiClientError` mapping.
- **Backend (`backend/src/main/java/com/heroine/ev/`):** Modular monolith (`vehicle`, `dealer`, `crm`, `testride`, `reservation`, `identity`, `customer`, `notification`, `admin`, `common`).

## 2. Existing Features
- Live vehicle & dealer discovery from PostgreSQL via `/api/v1/vehicles` and `/api/v1/dealers`.
- Interactive Savings & EMI calculator, colorway selector, test ride booking + pass lookup, non-payment `HELD` reservation workflow, CRM inquiry submission, and Admin/Customer portals.
