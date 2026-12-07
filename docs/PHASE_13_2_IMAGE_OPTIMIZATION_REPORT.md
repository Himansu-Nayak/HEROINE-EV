# HEROINE-EV — PHASE 13.2 IMAGE OPTIMIZATION REPORT

**Date:** 2026-12-01  
**Inspected Assets:**
- `public/images/bespoke/asset_battery_cutaway.png` (`647 KB`)
- `public/images/bespoke/asset_pulse_s_pavilion.png` (`645 KB`)
- `public/images/bespoke/asset_pulse_s_studio.png` (`643 KB`)

---

## 1. Forensic Inspection Findings

- **Actual Format:** Inspecting file magic bytes (`ffd8ffe000104a4649460001`) revealed all three files are **JPEG (JFIF)** images stored with `.png` filenames (no alpha transparency channel).
- **Usage:** Referenced in `src/data/ecosystem.ts`, `src/data/navigation.ts`, `src/data/vehicles.ts`, and `src/data/image-manifest.json`.
- **Visual Quality:** High-resolution dark studio photography (`HEROINE Pulse S` & battery cutaway) with clean lighting and zero compression artifacts.
- **Next.js Config:** `next.config.ts` sets `images: { unoptimized: true }` and `StitchImage.tsx` renders native `<img>` tags with `loading="lazy"` (non-priority) or `loading="eager"` (priority).

## 2. Decision: Retain Original Files (No Lossy Re-Encoding)

- Because these three assets are already JPEG-compressed (~645 KB hero/studio photography), no CLI WebP/AVIF encoder (`cwebp`/`sharp`) is installed, and `tests/integrity.test.mjs` + `image-manifest.json` bind exact `.png` paths, **original files are retained** to preserve visual fidelity and avoid breaking manifest/path contracts.
- **Recommended for Production (Phase 14):** Enable Next.js Image Optimization (`sharp` + `unoptimized: false`) or convert to AVIF/WebP with updated manifest paths.
