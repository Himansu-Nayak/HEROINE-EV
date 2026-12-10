# HEROINE-EV — Phase 19: Route Motion Matrix

| Route Group | Active KML Implementation | Status |
| --- | --- | --- |
| `/` (Homepage) | Hero Ignition hairline trace + light sweep, `MotionSignal` beacons, staggered hero reveal, precision corner reticles, `VehicleLineupSection` precision cards & torque CTAs, `EnergyPath` schematic, `TelemetryCounter` in Savings Teaser | **VERIFIED** |
| `/vehicles/*` | `PrecisionAssembly` chassis/powertrain stack + progressive `Reveal` (`KineticReveal`) | **VERIFIED** |
| `/technology`, `/charging` | `EnergyPath` interactive HyperDrive™ conduction & SuperGrid charge schematic | **VERIFIED** |
| `/charging/calculator` | `TelemetryCounter` live 5-year/3-year/annual/CO₂ readouts | **VERIFIED** |
| Global Consumer Shell | `TrajectoryLine` scroll rail, `ConsumerHeader` (`kml-panel-enter` mega-menu & search modal, `kml-drawer-enter` mobile drawer), `ConsumerFooter` (`MotionSignal`, `MotionPauseControl`) | **VERIFIED** |
| Global Dashboard & Account | `DashboardShell` (`MotionSignal`, `MotionPauseControl`), `/account` (`MotionSignal` telemetry sync) | **VERIFIED** |
| All 53 Public, Account & Admin Routes | Verified HTTP `200` with security headers via `tests/e2e_routes.mjs` | **VERIFIED** |
