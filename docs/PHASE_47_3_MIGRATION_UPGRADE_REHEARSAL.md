# Phase 47.3 — Populated V9-to-V13 Migration Upgrade Rehearsal

**Baseline:** `feat/phase47-controlled-baseline-recovery` at `06c45a1e311e342ade3a6b3744984ca7a80723d1`

**Database:** Isolated PostgreSQL 17.8; UTF8; `C` collation/ctype

**Result:** `VERIFIED` for this test environment

## Normal populated upgrade

The actual Flyway sequence in `backend/src/main/resources/db/migration/` was applied to a disposable database. Flyway migrated V1–V9, then synthetic test records were inserted using the V9 schema: one user, one customer, and one reservation. The customer included Odia and Chinese characters. A Veloce seed vehicle was also present as schema seed data.

Flyway then applied V10, V11, V12, and V13 sequentially. It validated 13 migrations and reported schema version 13. A second migrate to target 13 reported that the schema was current and performed no duplicate migration. After the upgrade, record counts remained unchanged: users 1, customers 1, reservations 1, vehicles 3. The Unicode values remained intact. The targeted Spring Boot/JPA repository test read those values after upgrade (1/1 passed), establishing repository compatibility for this fixture.

Flyway history contained 13 distinct successful versions. V1–V9 checksums recorded before the upgrade matched those recorded afterward:

| Version | Checksum |
|---:|---:|
| V1 | -1415240164 |
| V2 | -443652818 |
| V3 | -248712285 |
| V4 | 1317685764 |
| V5 | 1476378596 |
| V6 | -643451151 |
| V7 | -426270444 |
| V8 | 1187746625 |
| V9 | -2140670218 |
| V10 | 840261433 |
| V11 | -193164519 |
| V12 | 1810349143 |
| V13 | -211867442 |

Flyway validation succeeded with all 13 migrations. The full backend suite against a separate clean UTF8 PostgreSQL database also passed 36/36.

## Failure and recovery rehearsal

A second disposable database was migrated to V9. A test-only conflicting `email_otp_challenges` table was introduced to force V10 to fail on an existing relation. Flyway stopped at V9: history remained nine successful versions and no partial V10 table was left behind. After removing only the intentional test conflict, retry applied V10–V13 successfully. This verifies the tested PostgreSQL transactional-DDL failure/retry path; it does not establish recovery behavior for every possible storage or host failure.

## Scope and limitations

- Only disposable local PostgreSQL databases were used; no production data was used.
- The fixtures were synthetic and are not customer or commercial records.
- This rehearsal does not prove compatibility with a production database's unknown encoding/collation, extensions, size, privileges, or operational topology.
- No historical migration file was edited.
- No application migration or pricing file was changed.

**Migration gate:** **VERIFIED** on PostgreSQL 17.8 UTF8 for the exercised clean and populated upgrade paths. Production-environment parity remains a separate conditional dependency.
