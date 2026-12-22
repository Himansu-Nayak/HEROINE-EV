# HEROINE-EV — Phase 29: 405-File Forensic Inventory (PR #2 vs `feat/heroineev-premium-experience`)

| Category | File Count | Notes |
| --- | ---: | --- |
| Documentation (`docs/`) | 176 | Phase 16–28 forensic, audit, QA, and acceptance reports |
| Artifacts / Screenshots (`artifacts/phase-13.1/screenshots/`) | 117 | Visual QA PNGs committed in Phase 25 |
| Frontend / Shared Libs (`src/lib/`) | 28 | Configurator, Commerce, Email/OTP/Outbox, Operations, KML Motion |
| Frontend Pages / Layouts (`src/app/(consumer|admin|dealer|account)/`) | 22 | Configurator, Odisha coverage, Admin/Dealer portals |
| Frontend Components (`src/components/`) | 21 | KML Motion, Configurator, UnifiedOtpPanel, Admin/Dealer UI |
| API Routes (`src/app/api/`) | 16 | OTP, Reservations, Test Rides, Service Bookings, Commerce, Admin Outbox |
| Automated Tests (`tests/`) | 10 | Unit, E2E, RBAC, Odisha, Customer Journey, PG17 & Failure Injection |
| Root / Config / Other | 7 | `.env.example`, `.vscode/settings.json`, `BGR LOGO.png`, `package.json`, `package-lock.json` |
| Database Migrations (`backend/src/main/resources/db/migration/`) | 4 | `V10`, `V11`, `V12`, `V13` |
| Design System / CSS (`src/styles/`, `src/app/globals.css`) | 4 | Kinetic Motion Language & Kinetic Telemetry tokens |
| **Total** | **405** | Verified via `git diff --name-status origin/feat/heroineev-premium-experience..HEAD` |

## Files Requiring Attention (Not Deleted to Preserve History)
- `.vscode/settings.json` (committed in Phase 25): editor setting; harmless but optional.
- `BGR LOGO.png` (root PNG committed in Phase 25): static brand asset; verify placement in `public/` if referenced by UI.
- `artifacts/phase-13.1/screenshots/*.png` (117 PNGs): visual QA evidence; increases repo diff size (`405` files) but contains zero secrets.
- **Secrets Check:** Only `.env.example` and `backend/.env.example` are tracked; zero `.env`, `.pem`, `.key`, or credential files.
