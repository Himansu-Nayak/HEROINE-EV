# HEROINE-EV — Phase 19: Motion Forensic Audit

**Repository:** `Himansu-Nayak/HEROINE-EV`  
**Branch:** `feat/heroine-motion-experience`  
**Base Commit:** `0cdb59dc68a85c38525d20c9b774130f4bd86764`  
**Design System:** Kinetic Telemetry (`#111111`, `#0E0E0E`, `#FFFFFF`, `#F04491`, `#16A66A`)

---

## 1. Current Inventory of Motion, Styling & Dependencies
- **Dependencies (`package.json`):** Zero third-party animation libraries (no GSAP, Framer Motion, Lenis, AOS, Anime.js, React Spring, Lottie, or Three.js). Fonts are self-hosted (`@fontsource/space-grotesk`, `@fontsource/inter`, `@fontsource/jetbrains-mono`, `geist`).
- **Global CSS (`src/app/globals.css`):**
  - Tailwind v4 `@theme inline` tokens for Kinetic Telemetry colors, typography, spacing, and border radii.
  - Phosphor halo utilities (`.halo-green`, `.halo-green-lg`, `.halo-pink`, `.halo-pink-lg`).
  - `@media (prefers-reduced-motion: reduce)` global reset (`0.01ms` duration/transition).
- **Existing Motion Primitives (`src/components/ui/MotionPrimitives.tsx`):**
  - Single `Reveal` component using `IntersectionObserver` (`threshold: 0.12`).
- **Existing Continuous Animations:**
  - Tailwind `animate-ping` / `animate-pulse` status dots in `src/app/(consumer)/page.tsx`, `src/app/(dashboard)/account/page.tsx`, `src/components/layout/ConsumerFooter.tsx`, `src/components/layout/ConsumerHeader.tsx`, `src/components/layout/DashboardShell.tsx`, `src/components/ui/Badge.tsx`.
- **Existing Hover/Interactive Transitions:**
  - `group-hover:scale-105` on vehicle card thumbnails (`HomeInteractiveSections.tsx`), `transition-all` / `transition-colors` on buttons, tabs, and mega-menu links.

---

## 2. Identified Motion Defects
1. **Hidden Content Risk in `Reveal` (`MotionPrimitives.tsx`):** `Reveal` initializes at `opacity-0 translate-y-3.5` before `IntersectionObserver` fires. If JavaScript fails, hydrates late, or is blocked, content remains invisible.
2. **Permanent `will-change`:** `Reveal` permanently sets `will-change-[opacity,transform]`, holding unnecessary compositor layers after entrance completes.
3. **No Proprietary Electric-Mobility Language:** Hero, vehicle cards, battery/charging diagrams, booking steps, and telemetry counters lack cohesive electric-mobility choreography (no ignition sequence, no SVG energy conduction, no torque response, no precision assembly, no regenerative return).
4. **No User Motion Pause Control:** Continuous `animate-ping` / `animate-pulse` telemetry beacons have no in-app pause control (`data-motion-paused`) independent of OS `prefers-reduced-motion`.
5. **No Header/Drawer/Modal Continuity:** Desktop mega-menu, command search (`Ctrl/Cmd+K`), and mobile drawer toggle abruptly without connected enter/exit kinematics.

---

## 3. Product Imagery & Visual Assets Policy
- Existing photography (`/assets/products/scooter-white-original.png`, `/assets/products/scooter-models-original.jpg`, and `/images/*`) must remain intact and undistorted.
- No fabricated 3D geometry from flat photography; layering and clipping will use clean 2D editorial framing, SVG telemetry schematics, and precision geometric borders.
