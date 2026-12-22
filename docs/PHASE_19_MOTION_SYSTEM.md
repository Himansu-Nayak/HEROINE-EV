# HEROINE-EV — Phase 19: Kinetic Motion Language (KML) System

**Branch:** `feat/heroine-motion-experience`  
**Design System:** Kinetic Telemetry (`#111111`, `#0E0E0E`, `#FFFFFF`, `#F04491`, `#16A66A`)

## Architecture Overview
KML is a zero-dependency, browser-native motion architecture built on CSS custom properties, keyframes, SVG stroke conduction, CSS scroll-driven animations (`@supports (animation-timeline: scroll())`), and progressive `IntersectionObserver` + `requestAnimationFrame` orchestration.

## Core Components (`src/components/motion/`)
| Component | KML Family | Intended Use |
| --- | --- | --- |
| `MotionProvider` | System | Tracks `prefers-reduced-motion`, user pause state (`data-motion-paused`), and tab visibility (`data-kml-hidden`) |
| `MotionPauseControl` | Accessibility | Accessible `aria-pressed` toggle in `ConsumerFooter` and `DashboardShell` |
| `MotionSignal` | Telemetry | Replaces raw `animate-ping`/`animate-pulse` dots with pausable telemetry beacons |
| `KineticReveal` | Ignition / Torque / Precision / Regen / Trajectory | Progressive-enhancement reveal (`opacity: 1` by default on SSR) |
| `TrajectoryLine` | Trajectory | Top `2px` scroll-progress rail using native `scroll()` timeline with `rAF` fallback |
| `TelemetryCounter` | Telemetry | `rAF` numeric interpolation for genuine calculator/savings metrics |
| `EnergyPath` | Energy Flow / Regeneration | Interactive HyperDrive™ SVG dual-cell power bus & regen loop schematic |
| `PrecisionAssembly` | Precision | Interactive chassis/battery/motor layer stack explorer (`Separate Layers` / `Align Stack`) |
