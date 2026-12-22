# HEROINE-EV — Phase 21: Checkout Implementation

- **Checkout & Hold Review (`/reserve`):**
  - Displays configuration summary (`HRN-CFG-*`), verified base price, attached accessories, quotation status, and explicit **NON-PAYMENT HOLD (`HELD`)** payment mode notice.
  - Submits to `POST /api/reservations` with server-side configuration revalidation (`buildConfigurationSummary()`).
- **Payment Initiation API (`POST /api/commerce/payments/initiate`):**
  - Recalculates INR pricing server-side, enforces `quotationRequired` (`422`) and `gateway.configured` (`503`), never trusts client amounts, and never produces fake `SUCCESS` payments.
- **Customer & Admin Portals:**
  - `/account/bookings`: Displays allocation hold lifecycle notice and link to `/vehicles/configure`.
  - `/admin/reservations`: Displays Flyway `V11` order schema readiness and gateway configuration status alongside RBAC reservation controls.
