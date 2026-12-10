# PHASE 40 — TEST COVERAGE REPORT (MEASURED JACOCO + FRONTEND)

## Backend JaCoCo Measured Coverage (`backend/target/site/jacoco/jacoco.csv`, 117 classes)
- **Instruction Coverage:** `7,265 / 9,544` (**`76.12%`**)
- **Branch Coverage:** `238 / 551` (**`43.19%`**)
- **Line Coverage:** `1,583 / 2,015` (**`78.56%`**)
- **Method Coverage:** `516 / 657` (**`78.54%`**)

## Frontend & Full-Stack Suites
- `npm run typecheck`, `npm run lint`, `npm run build` (`70/70` routes): **PASS**
- `node --test tests/*.test.mjs`: **`16/16` PASS**
- `node tests/e2e_routes.mjs`: **`53/53` routes + `503` offline check PASS**
- `cd backend; mvn test package -q`: **PASS**
