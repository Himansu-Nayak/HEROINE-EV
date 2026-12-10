# HEROINE-EV — Phase 20: Browser QA

**Browser:** Dedicated Headless Chrome via CDP (`http://127.0.0.1:3101`)

- **Desktop `/vehicles/configure` (`1440x900`):**
  - `overflow: false`, `quotationVisible: true`, `reserveHref: "/reserve?model=pulse-s&variant=pulse-s-standard&color=cyber-quartz&acc=home-dock-pro&config=HRN-CFG-7256D2BD"`.
  - Switching to `Veloce Urban` disabled `All-Weather Touring Top Box` (`disabled: true`, `text: "Incompatible"`).
- **Mobile `/vehicles/configure` (`375x812`):** `mobileOverflow: false`; non-sticky mobile summary keeps scooter stage clear.
- **Reservation Handoff (`/reserve?...`):** `overflow: false`, `hasConfigRef: true`, `hasAccessory: true`.
- **Console Errors:** `[]` (Note: `ERR_CONNECTION_REFUSED` for optional Spring Boot `localhost:8080/api/v1/dealers` falls back cleanly to static cities).
- **Screenshots (`scratch/qa-screenshots/`):** `09-configurator-desktop.png`, `10-configurator-mobile-375.png`, `11-reserve-handoff.png`.
