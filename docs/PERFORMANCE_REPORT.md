# HEROINE-EV — Performance Report

- **Live Baseline (`https://heroineev.com/`):** `TTFB = 125ms`, `HTML transfer = 19 KB`, `FCP = 2256ms`, `Load = 3294ms` (measured via Chrome CDP).
- **Optimizations Applied:** Bundled `@fontsource/inter`, `@fontsource/space-grotesk`, and `@fontsource/jetbrains-mono` locally (zero font network latency), added `priority` loading on product hero imagery, and eliminated layout-thrashing animations (`GPU-only` `transform`/`opacity`).
- **Note:** Re-measurement against live `https://heroineev.com/` will run after owner authorizes deploying this release to `200.97.161.128`.
