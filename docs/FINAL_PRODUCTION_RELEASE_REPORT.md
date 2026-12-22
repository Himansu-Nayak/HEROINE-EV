# HEROINE-EV — Final Production Release Report

**Date:** 2026-12-22 12:55 IST (07:25 UTC)
**Repository:** `Himansu-Nayak/HEROINE-EV` (`https://github.com/Himansu-Nayak/HEROINE-EV.git`)
**Target Production Domains:** `https://heroineev.com`, `https://www.heroineev.com`

**Final Status:** `RELEASE READY — OWNER ACTION REQUIRED`

---

## 1. Release Readiness Summary

- **PR #4:** [#4 — `release: HEROINE-EV Odisha platform and production hardening`](https://github.com/Himansu-Nayak/HEROINE-EV/pull/4) (`OPEN`, `MERGEABLE`, `CLEAN`, unmerged).
- **Latest Verified Baseline SHA Prior to Final Validation Commit:** `8b2532b7968596e30709e55aad4c3813f4bff553` (`8b2532b`, 66 commits ahead of `origin/main` `1dc8a694c5effdda9bf9fd3c03bc7249c4284b57`).
- **GitHub Actions CI (Run `50985190651` on `8b2532b`):** **5/5 mandatory jobs `SUCCESS`**:
  - `Backend CI (Java 21)` (`157402421313`): `success`
  - `Security & Supply-Chain Hygiene` (`157402421574`): `success`
  - `PostgreSQL 17 Migration & Integration` (`157402421670`): `success`
  - `Frontend CI` (`157402421718`): `success`
  - `CI Acceptance Gate` (`157403035577`): `success`
- **PR #4 Review Threads:** **16 of 17** resolved with verified fixes; **1** (`5007742632`, guest booking vs mandatory OTP on `/reserve` and `/test-ride/book`) remains open for owner product decision.
- **Formal `APPROVED` Reviews:** **0** (`reviewDecision: ""`).
- **Production Deployment:** **Not executed.** Live site (`https://heroineev.com`) has **not** been updated by these commits and still serves the pre-Odisha release.
- **VPS State:** **Unverified** for readiness until a real read-only dry-run is executed on `srv2000528` (`200.97.161.128`).

---

## 2. Host Provisioning & Release Fingerprint Verification

### Linux Host-Provisioning Dry-Run Suite (`deployment/scripts/test-provision-host.sh`)
Wired into `.github/workflows/heroine-ci.yml` (`Security & Supply-Chain Hygiene` job on `ubuntu-latest`, alongside `bash -n` syntax validation for all `.sh` files and `js-yaml` validation for `heroine-deploy.yml`), with **no silent skipping** of the symlink test on Linux:

1. `fresh-missing-shared`: Fresh installation with missing `/opt/heroine-ev/shared` — warns and classifies `fresh` cleanly (exit `0`).
2. `pm2-missing-seed-release`: PM2 migration with missing/empty seed release — fails closed (`refusing to activate an empty/missing release`, exit `1`).
3. `pm2-migration-valid`: PM2 migration with valid custom non-rc1 seed release — classifies `pm2-migration` and plans PM2 stop-after-health migration (exit `0`).
4. `already-provisioned`: Already-provisioned systemd deployment with valid `current` symlink — enforced on Linux (must not skip; exit `0`).

### Release Fingerprint Regression Suite (`tests/release_fingerprint.test.mjs`)
Confirmed `deployment/scripts/remote-receive.sh` stages `release.json` in the release root (`<releases_dir>/<release_id>/release.json`) and `heroine-ev-frontend.service` runs with `WorkingDirectory=/opt/heroine-ev/current/frontend` (`../release.json` -> `current/release.json`). Verified locally (`RELEASE_TEST_EXIT=0`, 2/2 passed):
1. Co-located `../release.json` returns exact `sha`, `shortSha`, `releaseId`, and `Cache-Control: no-store`.
2. Missing co-located `release.json` ignores unrelated `release.json` files and returns `sha: "untagged"`, `shortSha: "untagged"`, `releaseId: null`, and `Cache-Control: no-store`.

---

## 3. Odisha-Wide Content, Security & Browser Verification

- **Codebase:** `src/` has **0** `Bangalore`/`Bengaluru`/`Indiranagar` references; Flyway `V1`–`V13` and `artifacts/phase-49/` are preserved untouched.
- **Playwright Chromium Production-Mode Verification (Local `next start`):** Unique per-request CSP nonces (`distinct: true`, no `'unsafe-inline'` in `script-src`), HTTP 200 across 7 routes × 2 viewports (Desktop `1440x900` & Mobile `390x844`), 0 `pageErrors`, 0 CSP console errors, 0 `Bangalore`/`Bengaluru` text, `Odisha` positioning verified on `/`.

---

## 4. Remaining Owner-Controlled Blockers

1. **Product Decision & Formal PR #4 Approval/Merge:**
   - Decide on open thread `5007742632` (retain guest booking vs require UI OTP on `/reserve` and `/test-ride/book`).
   - Submit formal `APPROVED` review and merge [PR #4](https://github.com/Himansu-Nayak/HEROINE-EV/pull/4) into `main`.
2. **GitHub Protected `production` Environment & Secrets (`total_count: 0` currently):**
   - Create protected environment `production` (required reviewer + `main` branch policy).
   - Add secrets: `HOSTINGER_VPS_HOST`, `HOSTINGER_VPS_USER`, `HOSTINGER_VPS_SSH_KEY`, `HOSTINGER_VPS_SSH_PORT`, `HOSTINGER_VPS_SSH_KNOWN_HOSTS`.
   - Set repository variable `PRODUCTION_ENVIRONMENT_READY=true` (keep `PRODUCTION_DEPLOY_ENABLED=false` initially).
3. **Real VPS Dry-Run & Provisioning (`srv2000528` / `200.97.161.128`):**
   - Run `bash deployment/host/provision-host.sh --deploy-pubkey <pubkey>` (dry-run first, then `--apply --yes`) as root during an approved change window.
4. **Dry-Run & Live Production Dispatch:**
   - Run `HEROINE-EV Production Deploy` in `dry_run=true` on `main`, verify preflight and migration gate, then set `PRODUCTION_DEPLOY_ENABLED=true` and run `workflow_dispatch` with `confirm_sha=<main_merge_sha>`, followed by live verification on `https://heroineev.com/api/release` and `https://heroineev.com`.
