# HEROINE-EV — Phase 54.0 Test Infrastructure

**Date:** 22 December 2026

- Orchestrator: `scripts/e2e/run-full-stack-acceptance.ps1` (`npm run test:e2e:full`).
- Acceptance suite: `tests/e2e/full-stack-acceptance.mjs`.
- Loopback-only binding (`127.0.0.1`), random non-5432 ports, ephemeral passwords, zero Docker requirement, zero production credentials, reliable `finally` teardown.
