# HEROINE-EV — Phase 31: Workflow Validation & Security Hardening

- **Workflow File:** `.github/workflows/heroine-ci.yml`
- **Action SHA Pinning (Phase 31.7):**
  - `actions/checkout@11d5960a326750d5838078e36cf38b85af677262 # v4`
  - `actions/setup-node@49933ea5288caeca8642d1e84afbd3f7d6820020 # v4`
  - `actions/setup-java@cf277c60eb25467037889841efdb72551f06f6c3 # v4`
- **Security Controls:** `permissions: contents: read`, `cancel-in-progress: true`, no `pull_request_target`, no production secrets, no deploy triggers.
- **Validation Note:** `actionlint` and Python PyYAML are not installed locally; structural YAML checks (zero tabs, required keys, SHA-pinned actions) and full local execution of all job commands passed. Remote GitHub Actions execution begins once the bootstrap branch is pushed/merged.
