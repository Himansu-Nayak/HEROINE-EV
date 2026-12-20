# Phase 50.1 — Release Handoff

**Date:** 20 December 2026
**Repository:** `https://github.com/Himansu-Nayak/HEROINE-EV.git`
**Branch:** `feat/phase49-odisha-wide-brand-transformation`
**Baseline parent HEAD:** `18b14a052222229d568bbf76016a3c3db51fe440`
**Remote base (`origin/main`):** `1dc8a694c5effdda9bf9fd3c03bc7249c4284b57`

## Handoff Status

- GitHub baseline preparation is complete.
- Explicit approval was obtained before commit and push.
- The reviewed baseline commit contains 157 files (155 pre-staged project files plus the two Phase 50.1 reports).
- Push target is the new branch `origin/feat/phase49-odisha-wide-brand-transformation` using:
  - `git push -u origin feat/phase49-odisha-wide-brand-transformation`
- **No Hostinger deployment was performed.**
- **Production release remains BLOCKED / NOT RELEASE-READY** until the open owner decisions below are resolved and production deployment is explicitly authorized.

## What This Baseline Contains

- Phase 47–48 production hardening: runtime env validation, security headers/HSTS, proxy-aware client IP handling, OTP grant enforcement controls, admin session handling, payment settlement/reconciliation guards, and disposable PostgreSQL isolation.
- Phase 49 Odisha-wide brand transformation and network-truth model: 606 PIB-reported EV stations (16 Dec 2025; 165 fast + 441 slow), HEROINE-EV verified counts 0, 30 districts with no fabricated coordinates or per-district counts.
- Phase 50 production-readiness, security verification, and owner decision register documentation.
- Phase 51 consumer UX/accessibility improvements: persistent city selection propagated to booking and reservation flows, mobile city picker, catalogue dossier links, lineup City filter, local-date test-ride scheduling, configurator configure routing, pressed-state controls, and the fail-closed `PRICING_NOT_ELIGIBLE` guard before gateway adapter invocation.
- Guard-protected disposable PostgreSQL 17 verification scripts and CI workflow provisioning.

## Verification Summary (Executed 20 Dec 2026)

| Check | Result |
| --- | --- |
| `npm run typecheck` | PASS |
| `npm run lint` | PASS (0 errors/warnings) |
| `npm run build` (smoke env) | PASS |
| Non-PG Node suites | PASS — 100/100 |
| Phase 49 brand/network tests | PASS — 5/5 |
| `npm run test:guard` | PASS — 9/9 |
| Backend `mvn -B test` | PASS — 40/40 |
| `npm run test:postgres` | PASS — disposable PostgreSQL 17.8 run `p48-20261220162020-c98b64de58da41b2b028cef768b33770`, temp cluster cleaned up |
| `git diff --cached --check` | PASS (exit 0) |

Logs and audit artifacts are under `%LOCALAPPDATA%\Temp\opencode\`:
- `phase50_1-build.log`
- `phase50_1-mvn-test.log`
- `phase50_1-node-nonpg.log`
- `phase50_1-postgres.log`
- `phase51-audit.json`
- Phase 51 before/after screenshots (`p51-before-*.png`, `p51-after-*.png`)

## Open Release Blockers and Owner Decisions

Do not deploy to production until these are explicitly resolved:

- **OD-01:** Odisha network/PIB evidence policy and verified-station promotion rules.
- **OD-02:** Pricing/specification decisions, including `PHASE48.1-PRICING-001` (Veloce Urban frontend INR 119,900 vs backend V3 seed INR 114,900).
- **OD-03:** Legal copy approval.
- **OD-04:** Payment gateway provider selection, credentials, live sandbox activation, and settlement verification.
- **OD-05:** Dealer sender identities.
- **OD-06:** Material Symbols hosting decision.
- **SEC-01:** `HEROINE_REQUIRE_OTP_GRANT=true` is not yet a hard production runtime validation requirement.
- **SEC-03:** Next.js admin mutation routes still lack a custom CSRF header.
- **SEC-04:** Admin pages remain client-gated only.
- **SEC-05:** Trusted proxy hops default `0` shares the OTP rate-limit bucket.
- **SEC-06:** CSP `script-src` still allows `'unsafe-inline'`.
- **SEC-07:** README references missing `PHASE_48_1_*` documentation files.

The default environment has no live payment gateway configured; gateway behavior remains fail-closed until credentials and activation are approved. Odisha network display must continue to show PIB-reported figures with source/label, HEROINE-EV verified zeros, no fabricated pins, and the existing `400+ EV Stations` brand copy alongside exact reported counts.

## Deployment Guardrails

1. Do not deploy to Hostinger or any production host without a separate explicit authorization.
2. Do not modify production VPS files or production PostgreSQL data.
3. Deploy only a reviewed Git commit from the pushed branch; never force-push or overwrite remote history.
4. Configure production secrets outside Git (environment/secret manager); never commit `.env`, keys, tokens, dumps, or credentials.
5. Keep the payment gateway fail-closed until OD-04 approval and live settlement verification are complete.
6. Preserve all owner-decision blockers and residual security findings until their owning decisions are recorded.

## Remote / Rollback Notes

- `origin/main` remains at `1dc8a694c5effdda9bf9fd3c03bc7249c4284b57`; this baseline push does not rewrite or update `main`.
- The target feature branch did not exist remotely before this push. If rollback of the GitHub branch is ever required, it must be an explicit owner-approved remote branch action; no destructive commands were used in Phase 50.1.
- Local ignored files (`backend/.env`, PostgreSQL backup dumps, build caches) and untracked generated QA artifacts under `artifacts/phase-49/` remain preserved on the workstation and excluded from Git.
