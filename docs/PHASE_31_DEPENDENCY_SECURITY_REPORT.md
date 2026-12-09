# HEROINE-EV — Phase 31: Dependency Security Reconciliation

## Advisory `GHSA-mrhx-c7xc-m3w5` (`zod < 4.6.6`, High)
| Branch / Ref | Resolved `zod` Version | Production `npm audit --omit=dev` | Full `npm audit` | Status |
| --- | --- | --- | --- | --- |
| `origin/main` | `3.25.76` | `1 high` (`GHSA-mrhx-c7xc-m3w5`) | `1 high, 1 low` | Inherited on `main` |
| `chore/heroine-ci-bootstrap` | `3.25.76` | `1 high` (`GHSA-mrhx-c7xc-m3w5`) | `1 high, 1 low` | Inherited from `origin/main` |
| PR #1 (`feat/heroineev-premium-experience`) | `4.6.7` | `0 high` | `1 low` (`minimatch` dev-only) | Fixed in PR #1 |
| PR #2 (`feat/heroine-transaction-integrity-reliability`) | `4.6.7` | `0 high` | `1 low` (`minimatch` dev-only) | Fixed in PR #2 |

- **Conclusion:** `GHSA-mrhx-c7xc-m3w5` is inherited from `origin/main` and already remediated in PR #1 and PR #2. Security checks remain enabled (`--audit-level=high`).
