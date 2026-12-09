# HEROINE-EV — Phase 31: GitHub Integration Plan

1. **Step 1 (Owner Action):** Authorize push of `chore/heroine-ci-bootstrap` to `origin` and creation of bootstrap PR -> `main`.
   - *Note:* The bootstrap PR itself will run `frontend-ci` and `security-hygiene` (which will flag `origin/main`'s inherited `zod 3.25.76` `GHSA-mrhx-c7xc-m3w5`), while `backend-ci` and `postgres-17-integration` will be `SKIPPED`.
2. **Step 2 (Owner Action):** Merge bootstrap PR into `main` so `.github/workflows/heroine-ci.yml` is present on the default branch.
3. **Step 3:** PR #1 (`feat/heroineev-premium-experience` -> `main`, which upgrades `zod` to `4.6.7`) receives `frontend-ci` + `security-hygiene` checks cleanly; merge PR #1 into `main`.
4. **Step 4:** Retarget PR #2 (`feat/heroine-transaction-integrity-reliability`) to `main` (and push Phase 29/31 CI commits if desired); all 4 jobs (`frontend-ci`, `backend-ci`, `postgres-17-integration`, `security-hygiene`) run and pass.
5. **Step 5:** Enable branch protection on `main` requiring those check names only *after* PR #2 lands on `main`.
