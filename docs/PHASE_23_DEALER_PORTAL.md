# HEROINE-EV — Phase 23: Dealer Portal

- **Route:** `/dealer` (`src/app/(admin)/dealer/page.tsx`)
- **Modules:** Overview, Assigned Reservations, Inventory Visibility, Service & Warranty.
- **Security & Honesty Controls:**
  - Displays `Payment Override: FORBIDDEN (GATEWAY ONLY)` via `canManuallyMarkReservationPaid()`.
  - Masks PII (`maskEmail`, `maskPhone`).
  - Inventory Visibility displays `UNVERIFIED (V12 Schema Ready)` with zero fabricated stock.
- **Status:** **VERIFIED** (`next build` + `tests/phase23_operations_rbac.test.mjs`).
