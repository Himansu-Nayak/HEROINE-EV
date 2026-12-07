# HEROINE-EV — PHASE 13.2 WCAG 2.2 AA CONTRAST REPORT

**Date:** 2026-12-01  
**Criteria:** WCAG 2.2 AA (`>= 4.5:1` normal text, `>= 3.0:1` large text `>= 24px` or bold `>= 18.67px`)  
**Pages Audited via Chrome `158` CDP Computed Styles:** `/`, `/vehicles/pulse-s`, `/test-ride/book`, `/reserve`, `/charging/locator`, `/account`, `/account/login`

---

## 1. Initial Finding & Minimal Remediation

- **Before Fix:** `--color-telemetry-muted` (`#7A7A7A`, `rgb(122, 122, 122)`) measured `4.22:1` on `surface-dark` (`#161616`) and `4.33:1` on `surface` (`#131313`) — below `4.5:1` for normal body/label text.
- **Fix Applied:** Updated `--color-telemetry-muted` in `src/app/globals.css` from `#7A7A7A` to **`#8A8A8A`** (preserving the exact neutral gray tone and brand palette).

## 2. Post-Fix Verification Results

- `/`: **0** real text contrast failures (`1` decorative `·` separator in `#242424`)
- `/vehicles/pulse-s`: **0** failures
- `/test-ride/book`: **0** failures
- `/reserve`: **0** failures
- `/charging/locator`: **0** failures
- `/account`: **0** failures
- `/account/login`: **0** failures
