# HEROINE-EV — PERFORMANCE AUDIT (PHASE 13K)

**Date:** 2026-12-01  
**Limitation:** Lighthouse / Core Web Vitals (`LCP`, `CLS`, `INP`) are **NOT VERIFIED** because `lighthouse` and headless browser tools are unavailable in this environment. All metrics below are measured directly from build artifacts and `public/images/`.

---

## 1. Measured Build & Asset Footprint

| Metric | Measured Value | Notes |
|---|---|---|
| **Static Image Assets (`public/images/`)** | **63 files, 4.50 MB total** | 59 Stitch assets + 4 bespoke assets |
| **Largest Images (> 500 KB)** | 3 bespoke PNGs (~643–647 KB each) | `asset_battery_cutaway.png` (647 KB), `asset_pulse_s_pavilion.png` (645 KB), `asset_pulse_s_studio.png` (643 KB) |
| **Next.js Image Optimization** | Disabled (`unoptimized: true` in `next.config.ts`) | Serves raw PNG/JPG without automatic AVIF/WebP or responsive `srcset` resizing |
| **Client JS Chunks (`.next/static/chunks`)** | **34 files, 1,071.0 KB total** (uncompressed) | 3 chunks > 100 KB: `224 KB`, `165 KB`, `110 KB` |
| **Font Loading** | Self-hosted (`@fontsource` + `geist`) | Zero render-blocking Google font CSS for primary text; `Material Symbols Outlined` still loads via external `<link>` |

---

## 2. Prioritized Performance Recommendations

1. **P2 — Compress/Convert Large Bespoke PNGs:** Convert the three ~645 KB PNGs in `public/images/bespoke/` to WebP/AVIF or enable Next.js Image Optimization (with `remotePatterns` or local `sharp`) before production.
2. **P2 — Measure Real Web Vitals:** Run Lighthouse (`desktop` & `mobile`) against `next start` once browser tooling is connected to establish baseline `LCP`, `CLS`, and `INP`.
3. **P3 — Self-Host Material Symbols:** Bundle or subset `Material Symbols Outlined` locally to remove the runtime external font stylesheet dependency.
