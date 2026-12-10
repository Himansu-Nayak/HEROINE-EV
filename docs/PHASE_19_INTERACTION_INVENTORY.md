# HEROINE-EV — Phase 19: Interaction Inventory

| Interaction | Implementation | Accessibility & Touch |
| --- | --- | --- |
| **Hero Ignition Sequence** | `.kml-hero-trace`, `.kml-hero-beam`, `.kml-hero-stagger-1..4`, `.kml-hero-product-frame` | Never blocks CTAs; disabled under `prefers-reduced-motion` / `data-motion-paused` |
| **Vehicle Card Precision & Torque CTA** | `.kml-card-precision` (pointer-fine hover lift only) + `.kml-cta-torque` | Touch tap feedback via `:active`; no hover-only content |
| **HyperDrive™ Energy Conduction** | `EnergyPath` SVG with `Drive` / `SuperGrid` / `Regen` mode buttons & 5 inspectable nodes | Keyboard `Enter`/`Space` + `aria-pressed`; static under reduced motion |
| **Chassis Precision Assembly** | `PrecisionAssembly` with `Separate Layers` / `Align Stack` toggle & layer selection | `aria-pressed` state + clear specification readout |
| **Telemetry Counters** | `TelemetryCounter` (`rAF` cubic-out interpolation) | Immediate SSR value; snaps instantly when motion is disabled |
| **Navigation Panels & Drawers** | `.kml-panel-enter` (mega-menu, `Ctrl/Cmd+K` search) & `.kml-drawer-enter` (mobile drawer) | `Escape` closes; focus ring preserved (`:focus-visible`) |
| **Motion Pause Control** | `MotionPauseControl` (`localStorage` persisted `heroine-kml-paused`) | `aria-pressed`, keyboard focusable, `Reduced Motion Active` badge when OS setting enabled |
