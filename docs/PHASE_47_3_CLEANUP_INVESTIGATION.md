# Phase 47.3 — Windows Route-Smoke Cleanup Investigation

**Result:** Defect reproduced and corrected in the test harness; post-fix smoke `VERIFIED`

## Reproduction

The original `tests/e2e_routes.mjs` started `npx next start` with `shell: true`, piped output, then synchronously invoked `taskkill /pid <child> /T /F` in `finally`. On Windows the test printed both success messages, including all 53 HTTP 200 route/security-header assertions and the expected backend-offline API responses, but the Node command remained alive in cleanup. The deprecation warning for spawning arguments through a shell was also reproduced. The exact test command was interrupted through its own command session after remaining stuck; no unrelated process was terminated.

The isolated route smoke reproduced the hang after all assertions. This is a harness lifecycle issue, not an application route failure. No evidence indicated an open browser process or a held test file. The server port was no longer listening while the wrapper remained blocked in cleanup.

## Targeted correction

`tests/e2e_routes.mjs` now starts the installed Next.js CLI directly with the current Node executable, without an `npx` shell wrapper; suppresses an extra Windows console; and signals/awaits only the exact spawned child, with a five-second bound. The application source, dependencies, migrations, and production configuration were not changed.

The fixed harness was copied into the disposable test source tree and rerun after the production build. All 53 routes and API checks passed, and the command exited with code 0. No unrelated processes were terminated.

**Gate:** **VERIFIED** for the observed Windows cleanup path. The changed harness is a source-tree test-only modification and is listed in the final diff.
