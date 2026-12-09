# HEROINE-EV — Phase 30: Proposed Bootstrap Pull Request

- **Title:** `chore(ci): establish automated frontend backend and PostgreSQL verification`
- **Base:** `main`
- **Compare:** `chore/heroine-ci-bootstrap`
- **Status:** Prepared locally (not pushed or created remotely pending owner authorization).

## Proposed PR Summary
1. **Why CI is required:** `main` currently has `0` GitHub Actions workflows (`actions/workflows` `total_count: 0`) and no branch protection.
2. **Jobs introduced:** `repo-capabilities`, `frontend-ci`, `backend-ci`, `postgres-17-integration`, `security-hygiene`.
3. **PostgreSQL isolation:** Ephemeral `postgres:17` container with temporary credentials and health checks; zero production DB access.
4. **Security restrictions:** Read-only `contents: read` token, no `pull_request_target`, no production secrets.
5. **Known limitations:** `origin/main` has `zod < 4.6.6` (`GHSA-mrhx-c7xc-m3w5`, resolved in PR #1/#2), so `security-hygiene` will flag that `high` advisory on `main` until PR #1/#2 merges.
6. **Impact on PR #1 & PR #2:** Once merged into `main`, GitHub Actions checks become available as required checks for `main` and PR #1/`main`-targeted PRs without modifying PR #1 or PR #2 bases.
