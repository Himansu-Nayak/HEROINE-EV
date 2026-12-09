# HEROINE-EV — Phase 20: Accessibility Audit

- **Keyboard & Screen-Reader Semantics:**
  - Model selector and Color Studio use `role="radiogroup"` + `role="radio"` + `aria-checked`.
  - Engineering Explorer tabs use `role="tablist"` + `role="tab"` + `aria-selected`.
  - Accessory toggle buttons expose `aria-pressed`, `disabled`, and descriptive `aria-label` (`Add <name>` / `Remove <name>` / `<name> incompatible with <vehicle>`).
- **Touch Targets:** Interactive selector pills and summary action buttons enforce `min-h-[44px]` (`36px+` for compact accessory action pills).
- **Reduced Motion:** `TelemetryCounter` and `ColorStudioStage` respect `prefers-reduced-motion` and `MotionPauseControl`, and no animation delays the Reservation CTA.
