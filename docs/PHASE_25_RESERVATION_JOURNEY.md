# HEROINE-EV — Phase 25: Reservation Journey

- **Status:** **IMPLEMENTED & VERIFIED** (`PROTOTYPE_HELD` / `HELD` non-payment mode; payment collection paused per Phase 22 owner decision)
- **End-to-End Integration:** `/vehicles/configure` → `/reserve` → `POST /api/reservations`.
- **Server-Side Protections (`src/app/api/reservations/route.ts`):**
  - Revalidates configuration and pricing via `buildConfigurationSummary()`.
  - Verifies `verificationToken` (`purpose: 'RESERVATION'`) when supplied (`403` on mismatch/tamper).
  - Enforces duplicate active-hold check (`409`) and `x-idempotency-key` replay protection.
