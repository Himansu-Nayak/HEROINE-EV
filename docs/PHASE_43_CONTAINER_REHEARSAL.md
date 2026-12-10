# PHASE 43 — CONTAINER REHEARSAL

- **Static Dockerfile Audit (`backend/Dockerfile`):** Multi-stage build (`eclipse-temurin:21-jdk-alpine` → `eclipse-temurin:21-jre-alpine`), runs as non-root `appuser` (`addgroup -S appgroup && adduser -S appuser -G appgroup`), exposes `8080`, `ENTRYPOINT ["java", "-jar", "/app/app.jar"]`.
- **Docker Compose / Frontend Container:** No root `Dockerfile` or `docker-compose.yml` exists on this PR #1 branch.
- **Local Daemon Execution:** **BLOCKED** — Docker Desktop Linux engine pipe (`//./pipe/dockerDesktopLinuxEngine`) is not running locally; live container build/startup could not be executed.
