# Phase 50.3 - QA Report

**Date:** 21 December 2026
**Repository:** `https://github.com/Himansu-Nayak/HEROINE-EV.git`
**Branch:** `feat/phase49-odisha-wide-brand-transformation`
**Baseline HEAD:** `c7e358d371e6ac18fc0168b2523b8c2e242aa75c`
**Classification:** **CONDITIONALLY COMPLETE** - implementation and local
verification are complete and passing; production enablement, host
provisioning, commit/push, and live deployment remain owner-gated and were not
attempted.

## 1. Verification environment

- OS: Windows, PowerShell 7 with Git Bash (`C:\Program Files\Git\bin\bash.exe`)
  for POSIX shell syntax and simulation.
- Node.js: `v25.9.0` (local tooling and `jar.mjs` runs); repository targets
  Node 22 for CI/builds.
- `js-yaml` from the repository's installed `node_modules` used for workflow
  parsing and topology assertions.
- Docker/PostgreSQL/SSH to the VPS were **not** used for execution in this
  phase; the real host was only inspected read-only during discovery
  (documented in `PHASE_50_3_VPS_DISCOVERY_REPORT.md`).
- No real symlink creation is available on this Windows workspace
  (`SeCreateSymbolicLinkPrivilege` absent). The simulation harness therefore
  uses a **test-only copy** of the scripts with a regular-file "symlink"
  acceptance patch, plus PATH shims for host commands (`id`, `sudo`,
  `systemctl`, `psql`, `pg_dump`, `pg_restore`, `curl`, `chmod`, `chgrp`, `ln`,
  `stat`, `df`, `uname`, `java`, `node`) and a synthetic `/tmp/phase503-sim`
  root. The repository scripts themselves are not symlink-hacked.

## 2. Executed checks and results

| Check | Method | Exit | Result |
| --- | --- | ---: | --- |
| Workflow YAML parse | `js-yaml` load of `heroine-ci.yml` and `heroine-deploy.yml` | 0 | PASS - CI jobs unchanged; deploy jobs `release-gate`, `deploy` |
| Workflow topology/security assertions | `validate-workflows.mjs` (triggers, permissions, environment gating, pinned action SHAs, SSH options, key handling, dry-run stop, migration gate, secrets allowlist, log artifact, summary) | 0 | PASS - **0 failures** |
| Workflow shell syntax | `bash -n` on all 9 extracted `run` blocks (GitHub expressions substituted) | 0 | PASS |
| Deployment shell syntax | `bash -n` on all 12 `.sh` files under `deployment/` | 0 | PASS |
| JDK jar inspection | `node deployment/scripts/lib/jar.mjs info/verify/migrations` on real local `backend/target/heroine-ev-backend-0.1.0-SNAPSHOT.jar` (66,293,609 bytes) | 0 | PASS - `java_major=21`, `spring_boot_version=3.4.3`, `has_prod_config=true`, `migration_count=13`, `verify` 395 entries |
| Local end-to-end simulation | `run-sim.sh` (see coverage below) | 0 | PASS - **134 passed, 0 failed** |
| Focused release.json mismatch test | `remote-receive.sh` with a fresh release ID but bundle metadata for another ID | 1 (expected) | PASS - rejected with `release.json release_id ... does not match`; no release directory published |
| Focused rollback fail-closed tests | Updated `rollback.sh` with unreadable target jar, forced database read failure (`SIM_PSQL_FAIL=1`), and valid dry-run | 1, 1, 0 | PASS - both failures refused before changes; valid dry-run passed without writes |
| Phase 50.2 disposable-DB guard regression | `npm run test:guard` | 0 | PASS - 9/9 tests |
| Phase 50.2 CI baseline regression | `git diff --name-only HEAD` and `heroine-ci.yml` parse/job assertion | 0 | PASS - no tracked files modified; CI retains 5 jobs, `push`/`pull_request`/`workflow_dispatch` |
| Repository hygiene gate | `node scripts/ci/check-repository-hygiene.mjs` with a temporary index (`git add -N` on Phase 50.3 additions only; real index untouched) | 0 | PASS - 1,179 tracked files checked, 971 text files scanned, 0 prohibited paths, 0 secret-pattern matches |
| Line-ending check | Byte scan of 26 new files for CR bytes | 0 | PASS - all 26 files are LF-only |
| Working-tree truth check | `git status --short`, `git diff --name-only HEAD` | n/a | PASS - only intended untracked Phase 50.3 files plus pre-existing `artifacts/phase-49/`; no tracked modifications, no commit/push |

### Local simulation coverage (134 assertions, 0 failures)

The harness exercises the actual repository scripts against a synthetic host
tree and records assertions by area:

| Area | Assertions | What was verified |
| --- | ---: | --- |
| Artifacts | 10 | Valid release passes; invalid release ID/SHA, missing frontend files, wrong build ID/Next version, wrong jar size/SHA, non-ZIP jar, wrong Java/Spring, missing prod config/migrations fail |
| Migrations | 17 | Applied=artifact passes; failed row, artifact missing applied version, description mismatch, pending without allowlist, wrong allowlist, pending with exact allowlist, bad jar, DB read failure fail/pass as expected |
| Backup | 19 | Verified non-zero dump + checksum + retention; `pg_dump` failure/empty/bad archive/verification failure/no TABLE DATA abort; no files/temp left on failure; baseline and non-predeploy files preserved; retention keeps configured count |
| Preflight | 3 | Provisioned-host dry-run passes, summary emitted, no files written |
| Deploy | 39 | Dry-run performs no host writes/restarts/state changes; live deploy A activates release, records previous/current/last-good/SHA, restarts only the two HEROINE-EV units, releases lock, preserves legacy releases; rejects active re-deploy without changes; health failure and restart failure trigger automatic rollback to A, update rollback state, leave DB untouched, and use only `pg_restore -l` listing for backup verification (no restore) |
| Rollback | 12 | Manual `--previous` restores A, records `rollback_from`, restarts only the two units, issues no DB mutation statements or `pg_restore`; schema-ahead refusal changes nothing; explicit `--allow-schema-ahead` succeeds without DB writes |
| Validation | 4 | Invalid release IDs/names/SHA rejected by deploy/activate/rollback |
| Health | 5 | All checks pass for active release; wrong active release, inactive service, and DB migration mismatch fail |
| Retention | 12 | Dry-run plans deletions without deleting; live prune keeps active, state-referenced old, newest managed releases, and legacy `v1.0.0-rc1-a487139` / `phase48-18b14a0`; prunes unprotected old managed release |
| Remote receive | 13 | Valid bundle staged (jar/frontend/metadata/scripts, group applied); overwrite refused with tree unchanged; bundle checksum mismatch rejected with no release; path traversal rejected; metadata mismatch rejected |

### Focused follow-up results

After the main simulation completed, two narrower security checks were run
against the final revised scripts/workflow:

1. **Real `release.json` mismatch rejection:** because the earlier harness
   assertion used an already-existing release ID (and therefore hit the
   overwrite guard first), a separate invocation used a fresh release ID with
   the mismatched bundle. It failed with
   `release.json release_id '20261221T000004Z-dddddddddddd' does not match '20261221T000007Z-abcdefabcdef'`
   and published no release directory.
2. **Rollback fail-closed checks:** `rollback.sh` was tightened so an
   unreadable target jar or unreadable database migration history refuses the
   rollback instead of skipping the schema-ahead check. Against a fresh
   synthetic release tree and the shimmed environment:
   - an unreadable target jar was refused (`unable to read artifact migrations ...`)
     with the release tree unchanged;
   - a forced `psql` failure was refused (`unable to read applied migrations ...`)
     with the release tree unchanged;
   - with a valid jar and readable Flyway history, `rollback.sh --dry-run`
     passed the schema check and printed only `[dry-run]` symlink/restart/health
     plans with the release tree unchanged.

## 3. What was simulated and what was NOT verified

| Capability | Verified in Phase 50.3? | Evidence / limitation |
| --- | --- | --- |
| Workflow YAML and gate topology | Yes | Parsed with `js-yaml`; topology assertions 0 failures; 9 run blocks pass `bash -n` |
| Deployment script syntax (12 scripts) | Yes | Git Bash `bash -n` all pass |
| Jar inspection on real backend artifact | Yes | Actual local built jar: Java 21, Spring Boot 3.4.3, prod config, 13 migrations |
| Artifact verification logic | Yes (simulation + real jar helper) | Release.json checks, frontend build checks, jar checks against fixtures |
| Release receiving/immutability | Yes (simulation) | Synthetic release tree; atomic rename; overwrite/checksum/path tests |
| Atomic activation and symlink behavior | Partly | Logic tested with a regular-file fake symlink on Windows; real Linux symlink semantics verified by code review only |
| Backup verification and retention | Yes (simulation) | Synthetic `pg_dump`/`pg_restore` shims; **not** a real PostgreSQL dump or restore |
| Migration gate logic | Yes (simulation + workflow assertions) | Synthetic `flyway_schema_history` TSV; **not** against live production database |
| Dry-run no-mutation behavior | Yes (simulation + workflow code) | No host writes/uploads/restarts/backups/state changes in simulated dry-runs |
| Automatic and manual rollback behavior | Yes (simulation) | Only application release restored; no DB mutation/restore; schema-ahead refusal tested |
| Health checks | Yes (simulation) | HTTP/service/DB checks with PATH shims; **not** real Nginx/systemd/PostgreSQL |
| Host provisioning script | **No** | Unexecuted by design; only `bash -n` and review |
| Real SSH key auth / pinned known_hosts | **No** | Workflow not run; no target secrets/environment exist yet |
| GitHub-hosted runner execution | **No** | Workflow file is untracked on a feature branch; `workflow_run` only activates after merge to `main` |
| GitHub protected `production` environment / reviewer approval | **No** | Owner configuration required |
| Phase 50.2 GitHub-hosted CI regression | **No new hosted run** | Phase 50.2 run `50665166123` remains the baseline; `heroine-ci.yml` is unchanged locally, and local guard/hygiene checks passed |
| Production deployment | **No** | Explicitly out of scope; no production mutation occurred |

A passing local simulation is **not** evidence of a successful production
deployment and does not replace the first approved dry-run/live run on GitHub
Actions.

## 4. Defects found and corrected during verification

| Defect | Fix |
| --- | --- |
| `check-artifacts.sh` validated the 64-char `backend_jar_sha256` with the 40-char commit-SHA validator | Added `validate_sha256()` in `common.sh` and used it for the jar SHA-256 |
| `activate.sh` and `deploy.sh` declared `local ... ""` (an empty variable name; Bash prints `not a valid identifier`) | Removed the stray empty argument |
| `remote-receive.sh` had a duplicated `mkdir` argument and an outdated "run as root" comment | Removed duplicate; corrected usage to the least-privilege deploy account |
| Workflow dry-run migration gate only compared version sets, not failed rows or description drift | Extended the read-only Python gate to fail closed on failed rows and description mismatches (and reject them before dry-run/live branching) |
| `rollback.sh` could skip schema-ahead checks when the target jar or DB migration read failed | Made both reads hard failures; rollback now refuses on uncertainty |
| Provisioning post-check ran preflight from a root-only checkout as `heroine-deploy` | Stages a temporary deploy-readable copy of preflight/common/config for the verification run |
| Workflow validated key file permissions after writing clear-content files | Uses `umask 077` for key/known_hosts writes and avoids echoing the configured host on known_hosts validation failure |

## 5. Limitations and residual risks

- **Real host integration is unverified** until owner-approved provisioning
  and a first dry-run/live run. In particular: real `sudo -n` rules, systemd
  units, PM2-to-systemd migration, sticky-bit permissions, and Node 20
  runtime behavior of the built Next.js app must be observed on the VPS.
- **PostgreSQL dump/restore path** was tested with shims only. The real backup
  role (`pg_read_all_data` + `CONNECT`) is created by the unexecuted
  provisioning script. The role lacks `BYPASSRLS`; if row-level security is
  later enabled on any table, preflight warns that a complete dump may require
  `BYPASSRLS` (currently 0 RLS tables were observed).
- **Node 20 vs Node 22:** the VPS has Node 20.20.2. This satisfies the Next.js
  minimum (>=20.9) but is older than the repository `.nvmrc` major (22); the
  build occurs on Node 22 in GitHub Actions and preflight only warns. An
  owner-approved Node 22 upgrade on the VPS would reduce runtime drift.
- **Existing frontend process:** the current frontend is root-owned PM2
  `heroine_ev`; the new systemd frontend unit does not exist until owner
  provisioning runs. Preflight intentionally fails closed until then.
- **Backup storage is local to the VPS** (`/opt/heroine-ev/backups`) with
  count-based retention; there is no off-host copy in Phase 50.3.
- **`workflow_run` activation:** the deploy workflow cannot run from the
  current feature branch; it only triggers after the reviewed workflow is on
  `main`.
- **GitHub API job verification** relies on the Actions jobs endpoint; very
  large rerun histories could return more than one page (`per_page=100`), which
  is far beyond the five-job CI workflow.
- **Windows simulation fidelity:** the test-only symlink patch means real
  `readlink -f`/sticky-bit/ownership behavior is not fully exercised locally.

## 6. Evidence and truthfulness statement

- Simulation log: `C:\Users\himan\AppData\Local\Temp\opencode\phase503\sim-output-2.txt`
  (harness: `...\phase503\run-sim.sh`; expected `passed=134 failed=0`).
- Workflow validation log: `...\phase503\workflow-validation-3.txt`
  (`WORKFLOW VALIDATION: failures=0, run_blocks=9`).
- No secrets, keys, env values, or backup contents were printed or committed.
- No production files, services, database state, DNS, Nginx config, or GitHub
  repository settings were changed.
- No commit or push was performed.

## 7. Final classification

**CONDITIONALLY COMPLETE**

All implementation and locally executable verification passed on the final
reviewed files (with the focused follow-up checks noted above). The phase is
not `COMPLETE` because real host provisioning, GitHub environment/secrets,
commit/push/merge, and production deployment remain separate owner-approved
actions and have not been executed.
