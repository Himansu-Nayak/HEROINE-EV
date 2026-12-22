# HEROINE-EV — Design System Specification

- **Colors (`src/app/globals.css`):** Architectural Onyx (`#111111`), Deep Ground (`#0E0E0E` / `#0B0B0B`), Crisp White (`#FFFFFF`), Heroine Pink (`#F04491`), Kinetic Electric Green (`#16A66A` / `#60DD9C`).
- **Typography:** Display `Space Grotesk` (`@fontsource/space-grotesk`), Body `Inter` (`@fontsource/inter`, fallback `GeistSans`), Technical `JetBrains Mono` (`@fontsource/jetbrains-mono`).
- **Focus & Motion:** `2px solid #F04491` `:focus-visible` ring; GPU-only `transform` + `opacity` reveals (`MotionPrimitives.tsx`) with `@media (prefers-reduced-motion: reduce)` compliance.
