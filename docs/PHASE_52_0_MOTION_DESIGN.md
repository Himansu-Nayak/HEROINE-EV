# HEROINE-EV — Phase 52.0 Motion Design

**Date:** 21 December 2026

## 1. Existing Motion Architecture (Kinetic Motion Language — KML)

HEROINE-EV uses a lightweight, zero-heavy-dependency CSS + React Context motion system:
- `src/components/motion/MotionProvider.tsx`: Tracks `prefers-reduced-motion`, user pause state (persisted preference), and `visibilitychange` (pauses when tab is hidden).
- `src/components/motion/MotionSignal.tsx`: Accessible status beacon replacing raw Tailwind `animate-ping`/`animate-pulse`.
- `src/components/motion/MotionPauseControl.tsx`: Accessible pause/resume control (`aria-pressed`).
- `src/components/motion/EnergyPath.tsx`: Interactive energy discharge/charge schematic tied to the HyperDrive™ powertrain section.
- `src/components/motion/KineticReveal.tsx`: Progressive reveal that never hides SSR content before hydration.
- `src/components/motion/TrajectoryLine.tsx`: Global directional motion line in `RootLayout`.
- Stylesheets: `src/styles/motion-tokens.css`, `motion-scenes.css`, `motion-interactions.css`, `motion-accessibility.css`.

## 2. Verification Results

Confirmed via `tests/phase19_motion.test.mjs` (5/5 passed):
- Zero heavy third-party animation dependencies in `package.json`.
- Reduced-motion, user pause, and hidden-tab pause CSS rules enforced.
- Progressive reveal never hides SSR content prior to hydration.
- Raw Tailwind `animate-ping`/`animate-pulse` replaced with `MotionSignal`.
- `MotionPauseControl` exposes `aria-pressed` and accessible toggle label.

## 3. Design Principles Maintained

- Hero ignition hairline trace, controlled beam sweep, and staggered typography reveal (`kml-hero-trace`, `kml-hero-beam`, `kml-hero-stagger-1..4`).
- No scroll hijacking or trapped mobile scrolling.
- `prefers-reduced-motion` collapses animations to `0.01ms` globally in `src/app/globals.css`.
