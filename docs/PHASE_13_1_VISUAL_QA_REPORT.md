# HEROINE-EV — PHASE 13.1 VISUAL QA REPORT

**Date:** 2026-12-01  
**Browser:** Headless Chrome `158.0.8127.37` (CDP)  
**Screenshots Captured:** `117` PNGs across `39` routes × `3` viewports in `artifacts/phase-13.1/screenshots/`

---

## 1. Browser Automation Recovery (Task B)
- **Root Cause of Earlier Failure:** `chrome_devtools` MCP timed out waiting for an already-running Chrome instance with `--remote-debugging-port=9222`, and standalone `chrome.exe --screenshot` failed without an explicit `--user-data-dir`.
- **Resolution:** Spawned headless Chrome `158` directly with `--headless=new --disable-gpu --no-sandbox --remote-debugging-port=9223..9225 --user-data-dir=...` and connected via Node 25 built-in `WebSocket` + CDP — **zero extra npm dependencies added**.

## 2. Visual Findings & Fixes Applied
1. **P1 — Desktop Header Overflow (`1640px > 1440px`) across Consumer Shell:** `ConsumerHeader.tsx` overflowed `1440px` cutting off `BOOK TEST RIDE` and `RESERVE`. Fixed by tightening header container padding (`lg:px-6 2xl:px-margin`), nav spacing (`gap-2.5 2xl:gap-4`, `text-[11px] 2xl:text-label-data`), and CTA button padding. Re-verified `/` at `1440px`: `scrollWidth: 1425 <= 1440`, zero clipping.
2. **P2 — Mobile Header Clipping (`390px`):** `Reserve` pill in mobile top bar pushed the hamburger button off-screen. Hid the redundant top-bar `Reserve` button below `sm` (`hidden sm:inline-flex`, keeping `Reserve` in the mobile drawer and hero CTA). Re-verified `/` at `390px`: `scrollWidth: 390 === 390`.
3. **P2 — `/account/garage` Tablet Overflow (`971px > 768px`):** Provisioning form used `md:flex-row` beside the `256px` sidebar. Changed to `lg:flex-row`. Re-verified at `768px`: `scrollWidth: 753 <= 768`.
4. **False-Positive Lazy Images:** `loading="lazy"` images (`05-...jpg`, `06-...png`, `asset_battery_cutaway.png`) were verified present on disk (`32KB`, `132KB`, `647KB`) and loaded with `naturalWidth > 0` when scrolled through (`broken: []`).
