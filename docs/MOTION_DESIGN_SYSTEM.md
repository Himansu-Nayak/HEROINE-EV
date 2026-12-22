# HEROINE-EV — Design System & Motion System Specification (Phases 3 & 6)

## 1. Brand Color Tokens
- **Architectural Onyx:** `#111111` (elevated surfaces, cards, navigation)
- **Deep Ground:** `#0E0E0E` / `#0B0B0B` (primary canvas)
- **Crisp White:** `#FFFFFF` (high-contrast typography, studio scooter stage)
- **Heroine Pink:** `#F04491` (primary conversion CTA, brand signature, focus ring)
- **Kinetic Electric Green:** `#16A66A` / `#60DD9C` (telemetry, range, sustainability, SuperGrid™)

## 2. Typography
- **Display / Headlines:** `Space Grotesk` (`@fontsource/space-grotesk`, weights 400–700)
- **Body / UI:** `Inter` (`--font-inter`, weights 400–600) with `GeistSans` fallback
- **Technical / Telemetry:** `JetBrains Mono` (`@fontsource/jetbrains-mono`)

## 3. Motion Design System Rules
- **GPU-Only Properties:** Animate strictly `transform` and `opacity` (zero layout-thrashing `width`/`height`/`top`/`left` animations).
- **Reduced Motion:** Honor `@media (prefers-reduced-motion: reduce)` globally and in JS `IntersectionObserver` hooks (render immediately with zero delay).
- **Timing:** `cubic-bezier(0.22, 1, 0.36, 1)` (`500ms`–`650ms` for section reveals, `200ms` for interactive hover/focus states).
- **No Scroll Hijacking:** Native browser scrolling only; subtle `IntersectionObserver` once-per-element entrance reveals.
