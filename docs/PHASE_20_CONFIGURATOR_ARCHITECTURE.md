# HEROINE-EV — Phase 20: Configurator Architecture

## Strongly Typed Domain (`src/lib/configurator/types.ts` & `src/lib/configurator/engine.ts`)
- `Vehicle`, `VehicleVariant`, `VehicleFinish`, `VehicleAccessory`, `VehicleSpecification`, `VehicleAvailability`, `VehicleConfiguration`, `VehicleConfigurationSummary`
- **Single Source of Truth:** Imports `VEHICLES` from `src/data/vehicles.ts` and `ACCESSORIES` from `src/data/ecosystem.ts`.
- **Separation of Concerns in `VehicleConfigurationSummary`:**
  - `facts`: Verified vehicle price, specs, finish metadata.
  - `selections`: `vehicleId`, `variantId`, `finishId`, `accessoryIds[]`.
  - `estimates`: Indicative monthly EMI / commute savings estimate (clearly labeled estimate).
  - `unverified`: `accessoriesPricingIncomplete: boolean`, `quotationRequired: boolean`, `unverifiedNotes: string[]`.
- **Stable Identity & Persistence:**
  - Deterministic configuration reference (`HRN-CFG-<hash>`).
  - URL query serialization (`?model=...&variant=...&color=...&acc=...`) + `localStorage` draft persistence (`heroine-cfg-draft-v1`), always sanitized and revalidated against `VEHICLES` & `ACCESSORIES` (never trusting client storage for prices or availability).
  - Server-side revalidation endpoint / schema helper for `/api/reservations` and `/reserve`.

## UI Architecture
- **Configurator Route (`/vehicles/configure` + embedded on `/reserve` handoff):**
  - **Left:** Large crisp vehicle presentation (`ColorStudio` with actual model/finish assets, undistorted proportions, finish badge).
  - **Right:** Model selector, Variant/Trim selector, `ColorStudio` finish selector, `AccessoryStudio` compatibility-aware selector, and `EngineeringExplorer` specs/energy drawer.
  - **Bottom:** Persistent `SmartConfigurationSummary` bar with verified base price, accessory quotation status, reset, share link copy, and Continue to Reservation (`/reserve?model=...&variant=...&color=...&acc=...&config=...`).
