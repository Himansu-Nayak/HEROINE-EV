# HEROINE-EV — Phase 19: Accessibility Audit

- **`prefers-reduced-motion: reduce`:** Enforced in `src/styles/motion-accessibility.css` and `MotionProvider.tsx` (`animation: none !important; transition: none !important; opacity: 1 !important; transform: none !important;`).
- **User Pause Control:** `MotionPauseControl` toggles `data-motion-paused="true"` on `<html>`, pausing all continuous `.kml-beacon-ring` and `.kml-energy-flow-loop` animations.
- **Background Tab Auto-Pause:** `MotionProvider` listens to `visibilitychange` and sets `data-kml-hidden="true"` when hidden.
- **No Hidden SSR Content:** `KineticReveal` renders visible (`opacity: 1`) on SSR and only transitions `pending` when hydrated and below viewport (`[data-kml-ready="true"]`).
- **Automated Verification:** `tests/phase19_motion.test.mjs` (`5/5` passed) verifies accessibility CSS rules, `aria-pressed`, progressive enhancement, and zero raw `animate-ping`/`animate-pulse` beacons.
