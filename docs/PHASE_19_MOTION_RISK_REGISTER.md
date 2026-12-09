# HEROINE-EV — Phase 19: Motion Risk Register

| Risk ID | Risk Description | Impact | Mitigation |
| --- | --- | --- | --- |
| `MR-01` | SSR content hidden at `opacity: 0` before JS hydrates or if JS fails | High (Accessibility & SEO) | Progressive enhancement: content is visible by default (`opacity: 1`); entrance animation only activates when `data-kml-ready="true"` is set and element is below/entering viewport. |
| `MR-02` | Hydration mismatch from `window.matchMedia` or `navigator` during SSR | High (React 19 / Next 16) | Initialize `MotionProvider` with deterministic SSR-safe defaults; sync `prefers-reduced-motion` and `localStorage` pause state inside `useEffect`. |
| `MR-03` | Layout thrashing / CLS from animating `width`, `height`, `top`, or `margin` | Medium (Performance) | Restrict motion to compositor-friendly `transform`, `opacity`, `clip-path`, and SVG `stroke-dashoffset`. Release `will-change` after animation completion. |
| `MR-04` | Continuous `animate-ping` / `animate-pulse` draining battery or bothering vestibular-sensitive users | Medium (Accessibility) | Route continuous beacons through `MotionSignal` + `data-motion-paused` + `prefers-reduced-motion` + `visibilitychange` auto-pause when tab is hidden. |
| `MR-05` | Scroll-driven animations unsupported on older browsers | Low (Compatibility) | Wrap `animation-timeline` inside `@supports (animation-timeline: view())` with `IntersectionObserver` / static fallback. |
| `MR-06` | Over-animating emergency/admin flows (`/ownership/roadside`, `/admin/*`) | High (Usability) | Keep roadside emergency CTAs static & immediate; use restrained `120ms–180ms` telemetry status cues in admin/dashboard views. |
| `MR-07` | Product image distortion | High (Brand) | Never apply non-uniform scale or fake 3D perspective distortion to scooter photography; animate framing/telemetry overlays and uniform `scale` within `1.00–1.03`. |
