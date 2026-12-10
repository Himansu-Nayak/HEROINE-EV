# HEROINE-EV — Phase 29: Backend CI

- **Runtime:** Eclipse Temurin Java `21` (matching `<java.version>21</java.version>` in `backend/pom.xml`), Spring Boot `3.4.3`.
- **Steps:** `cd backend && mvn test -B` with Maven dependency caching (`cache-dependency-path: backend/pom.xml`).
- **Branch Compatibility:** Checks `[ -f backend/pom.xml ]` so the same workflow runs cleanly on `main` (which does not yet include `backend/`) as well as stacked feature branches.
