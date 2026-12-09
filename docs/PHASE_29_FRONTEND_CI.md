# HEROINE-EV — Phase 29: Frontend CI

- **Runtime:** Node.js `22` (matching `@types/node ^22.10.0` in `package.json`; local verification also passed on Node `25.9.0`).
- **Steps:** `npm ci` -> `npm run typecheck` -> `npm run lint` -> `node --test` (all `tests/*.test.mjs` except `phase26_postgres_integration.test.mjs`) -> `npm run build` -> `node tests/e2e_routes.mjs`.
- **Failure Policy:** No `continue-on-error`; any TypeScript, ESLint, unit test, build, or E2E route failure fails the job.
