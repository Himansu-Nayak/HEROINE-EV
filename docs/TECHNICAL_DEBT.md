# HEROINE-EV — Technical Debt & Implementation Roadmap (Phase 0)

## 1. Identified Technical Debt & Experience Gaps
1. **Missing Dedicated Product Pages (High):** Only `/vehicles/pulse-s` exists; `/vehicles/apex-gt` and `/vehicles/veloce-urban` do not exist as dedicated product storytelling pages (or `/vehicles/[slug]` dynamic route).
2. **Render-Blocking External Font Stylesheet (High):** `layout.tsx` loads Google Fonts `Material Symbols Outlined` via `<link rel="stylesheet">`, pushing live `FCP` to `2256ms`.
3. **Missing Canonical `<link rel="canonical">` Tags (Medium):** Live `/` audit showed `hasCanonical: false` (`canonical: ""`).
4. **Typography Alignment (Medium):** Design system specifies `Inter` as secondary body font alongside `Space Grotesk` and `JetBrains Mono`; currently `GeistSans` is mapped instead of `Inter`.
5. **Product Hero Stage & Motion Polish (Medium):** White scooter studio cutouts sit in stark white boxes on `#0B0B0B`; no cohesive scroll-reveal/motion utility module (`MOTION_DESIGN_SYSTEM.md`) exists yet.

## 2. Implementation Roadmap (Phases 3–17)
1. **Phase 3–5:** Add dedicated product pages (`/vehicles/apex-gt` and `/vehicles/veloce-urban`) with model-specific storytelling, specs, colorways, pricing, FAQs, and test-ride/reserve CTAs; refine homepage automotive hero & product showcase.
2. **Phase 6:** Create reusable motion primitives (`Reveal`, `CountUpMetric`, `prefers-reduced-motion` safe) and document `MOTION_DESIGN_SYSTEM.md`.
3. **Phase 11–13:** Add `alternates.canonical` across pages, add `Inter` font (`@fontsource/inter` or `next/font/google`), optimize `Material Symbols` loading (`display=swap` / non-blocking or local), add `priority`/`fetchPriority="high"` to hero image.
4. **Phase 15–17:** Run full 11-viewport (`320px`–`1920px`) QA, functional/accessibility/performance/SEO/security verification, and produce all Phase 17 acceptance reports (keeping production VPS untouched until owner approves release).
