# HEROINE-EV — Phase 19: Motion Design Direction (Kinetic Motion Language)

**Kinetic Motion Language (KML)** is HEROINE-EV's proprietary motion system expressing electric power, mechanical precision, and live telemetry across seven distinct motion families:

| Family | Purpose | Trigger | Duration | Easing | Direction | Reduced-Motion Alternative | Mobile Adaptation |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **A. IGNITION** | Brand activation & hero product reveal | Mount / route entry | `420ms–780ms` | `cubic-bezier(0.16, 1, 0.3, 1)` (snap-settle) | Outward from centerline | Immediate crisp render; static hairline border | Single-stage reveal; reduced glow spread |
| **B. TORQUE** | Power, acceleration, chassis switching | User click / filter / card hover | `220ms–380ms` | `cubic-bezier(0.2, 0.9, 0.25, 1)` (high initial impulse) | Forward horizontal (`+X`) | Instant state swap; crisp border highlight | Tap feedback (`scale(0.985)`) without hover dependency |
| **C. ENERGY FLOW** | Battery conduction, charging & SuperGrid | Scroll view / interactive toggle | `900ms–1600ms` | `cubic-bezier(0.4, 0, 0.2, 1)` | Along SVG circuit path | Static illuminated circuit path | Simplified SVG stroke count |
| **D. TRAJECTORY** | Scroll storytelling & navigation continuity | Scroll progress / nav interaction | `180ms–320ms` (nav) / scroll-linked | `cubic-bezier(0.22, 1, 0.36, 1)` | Vertical / directional | Static progress rail; instant nav open | No scroll-linked parallax; clean sticky rail |
| **E. PRECISION** | Engineering alignment & component assembly | Hover / focus / section entry | `240ms–440ms` | `cubic-bezier(0.19, 1, 0.22, 1)` | Axial X/Y snap | Immediate aligned frame | Touch-activated expand/inspect |
| **F. REGENERATION** | Deceleration, recovery & stable return | Blur / close / reset / filter clear | `260ms–360ms` | `cubic-bezier(0.32, 0, 0.15, 1)` | Return to origin (`0, 0`) | Instant return | Instant settle |
| **G. TELEMETRY** | Data-driven counters, gauges & status beacons | Data change / state update | `160ms–520ms` | `cubic-bezier(0.16, 1, 0.3, 1)` | Incremental / pulse | Immediate value update; static indicator | Compact numeric formatting |

## Engineering Stack (Browser-Native First)
1. **CSS Custom Properties & Keyframes** (`src/styles/motion-tokens.css`, `motion-scenes.css`, `motion-interactions.css`, `motion-accessibility.css`)
2. **SVG `stroke-dashoffset` & path conduction** (`EnergyPath`, `TrajectoryLine`)
3. **CSS Scroll-Driven Animations** (`animation-timeline: view()` / `scroll()`) behind `@supports` progressive enhancement
4. **IntersectionObserver + `requestAnimationFrame`** (`KineticReveal`, `TelemetryCounter`) with progressive enhancement so SSR content is **always visible** even without JS.
5. **User Pause Control** (`MotionProvider` + `MotionPauseControl`) toggling `data-motion-paused="true"` on `<html>`.
