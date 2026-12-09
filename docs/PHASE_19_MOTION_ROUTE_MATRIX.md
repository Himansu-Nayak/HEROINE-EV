# HEROINE-EV — Phase 19: Motion Route Matrix

Every existing route mapped to its **Kinetic Motion Language (KML)** families, interactive choreography, mobile adaptation, and accessibility constraints.

| Route(s) | Primary KML Families | Choreography & Purpose | Mobile & Reduced-Motion Behaviour |
| --- | --- | --- | --- |
| `/` | **IGNITION**, **TORQUE**, **TRAJECTORY**, **TELEMETRY** | Hero Ignition signal trace → layered scooter reveal → staggered telemetry metrics (`TelemetryCounter`) → scroll handoff (`TrajectoryLine`) → interactive vehicle lineup & cockpit | Reduced simultaneous layers; instant content visibility; no parallax/pinning |
| `/menu` | **TRAJECTORY**, **PRECISION** | Directory navigation alignment, category card precision hover/focus geometry | Touch-clear tap states, zero hover-only info |
| `/vehicles`, `/vehicles/pulse-s`, `/vehicles/apex-gt`, `/vehicles/veloce-urban` | **TORQUE**, **PRECISION**, **REGENERATION** | Chassis filter torque transitions, colorway crossfade, spec precision alignment, battery/engineering callouts | Full-width stacked cards; tap-friendly colorway pills |
| `/vehicles/compare`, `/compare` | **PRECISION**, **TELEMETRY** | Column-aligned specification comparison, numerical metric transitions | Horizontal-scroll-free responsive cards on `<768px` |
| `/pricing`, `/savings-calculator` | **TELEMETRY**, **REGENERATION** | Immediate price readability, EMI & commute savings `TelemetryCounter` transitions | Instant numeric updates on reduced-motion |
| `/accessories` | **PRECISION**, **REGENERATION** | Precision assembly cards, functional bag/quantity selection feedback | Clear touch targets (`>= 44px`) |
| `/technology`, `/charging`, `/charging/locator`, `/charging/calculator`, `/academy`, `/about`, `/about/sustainability`, `/about/investors` | **ENERGY FLOW**, **PRECISION**, **TRAJECTORY** | Custom SVG `EnergyPath` conduction, cell sequencing, charge-state progression (clearly marked illustrative where non-live), lifecycle storytelling | Static SVG energy paths on `prefers-reduced-motion` |
| `/test-ride`, `/test-ride/book`, `/test-ride/pass`, `/reserve`, `/dealers`, `/dealers/indiranagar`, `/dealers/[slug]`, `/contact/inquiry` | **TRAJECTORY**, **IGNITION**, **TELEMETRY** | Wizard step progression, dealer location signal, pass/QR reveal, confirmation only after API success | Zero blocking transitions between form steps |
| `/ownership`, `/ownership/*`, `/account`, `/account/*` | **TELEMETRY**, **REGENERATION**, **PRECISION** | Garage identity reveal, service/warranty step progression, immediate roadside emergency controls (no distracting motion) | Emergency actions static & immediate |
| `/admin/*` | **TELEMETRY**, **PRECISION** | Functional status transitions, table/metric updates, notification pills without hindering operational speed | Crisp `120ms–180ms` state cues only |
