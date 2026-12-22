# HEROINE-EV — Phase 19.1: Live Browser Motion QA

**Branch:** `feat/heroine-motion-visual-acceptance`  
**Browser Engine:** Dedicated Headless Google Chrome (`C:\Program Files\Google\Chrome\Application\chrome.exe`) via Chrome DevTools Protocol (CDP) on `http://127.0.0.1:3100`

## Live Browser Checks Executed
- **Homepage (`/`):**
  - Hero Ignition hairline trace, `MotionSignal` beacons (`beaconCount: 5`), `TrajectoryLine` (`trajectoryRailCount: 1`), scooter image natural ratio (`818x758` rendered `460x426`), zero horizontal overflow (`scrollWidth: 1425 <= 1440`).
  - `EnergyPath` interactive schematic: clicked `Regen` mode -> `aria-pressed="true"` verified, visual inspection confirmed pink regenerative conduction loop (`02-home-energypath-regen.png`).
  - `MotionPauseControl` footer toggle: clicked `Pause Motion` -> `aria-pressed="true"`, `data-motion-paused="true"`; clicked `Resume Motion` -> `aria-pressed="false"`, `data-motion-paused="false"`.
- **Vehicle Detail (`/vehicles/pulse-s`):**
  - `PrecisionAssembly` (`HEROINE Pulse S Chassis & Powertrain Stack`): clicked `Separate Layers` -> `Align Stack` active (`explodedActive: true`), zero horizontal overflow, visually verified (`06-vehicle-precision-assembly.png`).
- **Charging Calculator (`/charging/calculator`):**
  - Rendered cleanly with `TelemetryCounter` readouts and zero console/network errors (`07-charging-calculator.png`).
- **Console & Network:** `consoleErrors: []`, `networkFailures: []`.

## Captured Evidence (`scratch/qa-screenshots/`)
- `01-home-hero-1440.png`
- `02-home-energypath-regen.png`
- `03-home-footer-pause.png`
- `04-home-mobile-375.png`
- `05-mobile-drawer-375.png`
- `06-vehicle-precision-assembly.png`
- `07-charging-calculator.png`
- `08-home-reduced-motion.png`
