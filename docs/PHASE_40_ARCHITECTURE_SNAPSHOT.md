# PHASE 40 — ARCHITECTURE SNAPSHOT

- **Frontend:** Next.js 16.4.6 (`70` build routes), React 19, TypeScript (`tsc --noEmit`), `zod@^4.6.7`, `src/lib/api/client.ts` + `src/lib/api/backend-proxy.ts` + `src/lib/pricing/authoritative-catalog.ts`.
- **Backend:** Java 21, Spring Boot 3.4.3, `spring-security`, Flyway (`V1`–`V9` on PR #1; `V1`–`V13` compatibility verified), `jacoco-maven-plugin` `0.8.12`.
- **Database:** PostgreSQL 17.8 (verified via isolated test DBs, dropped post-test).
