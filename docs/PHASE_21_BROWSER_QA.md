# HEROINE-EV — Phase 21: Browser QA

- **Chrome CDP Verification (`/vehicles/configure` -> `/reserve`):**
  - Desktop (`1440x900`) & Mobile (`375x812`): `overflow: false`, `hasConfigRef: true`, `hasAccessory: true`, `consoleErrors: []`.
  - Incompatible accessory (`touring-top-box` on `veloce-urban`) disabled cleanly (`disabled: true`).
  - Checkout displays `NON-PAYMENT HOLD (HELD)` and `Quotation Required` accurately.
- **Screenshot Artifacts (`scratch/qa-screenshots/`):** `09-configurator-desktop.png`, `10-configurator-mobile-375.png`, `11-reserve-handoff.png`.
