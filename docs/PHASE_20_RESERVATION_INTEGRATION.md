# HEROINE-EV — Phase 20: Reservation Integration

- **URL Handoff (`/vehicles/configure` → `/reserve`):**
  - Preserves `model`, `variant`, `color`, `acc`, and `config` (`HRN-CFG-*`).
  - `/reserve` (`src/app/(consumer)/reserve/page.tsx`) displays the **Configuration Review** panel (Config Ref, Verified Ex-Showroom Base Price, Attached Accessories, Quotation Notice, and `"Modify Configuration in Studio →"` link).
- **Server-Side Revalidation (`src/app/api/reservations/route.ts`):**
  - `POST /api/reservations` validates input via `reservationSchema` (`src/lib/validation.ts`) and recomputes `buildConfigurationSummary()` on the server, preventing client-side price or compatibility tampering.
- **Non-Payment Hold Preserved:** Reservation status remains `PROTOTYPE_HELD` / `HELD`; zero payment gateway or fake checkout flows added.
