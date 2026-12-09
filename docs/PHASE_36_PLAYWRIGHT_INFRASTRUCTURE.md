# HEROINE-EV — Phase 36: Playwright Browser Infrastructure

- **Package Installed:** `playwright` added to `devDependencies` (`package.json` / `package-lock.json`); Chromium v1255 (`chrome-win64` + headless shell) installed cleanly.
- **Test Script:** `tests/phase36_browser_e2e.mjs` — boots `next start -p 3136 -H 127.0.0.1` against the built production bundle, executes headless Chromium tests, captures screenshots to `artifacts/phase-36/screenshots/`, and terminates the server cleanly.
- **Zero Production Dependencies:** `playwright` is strictly a `devDependency`.
