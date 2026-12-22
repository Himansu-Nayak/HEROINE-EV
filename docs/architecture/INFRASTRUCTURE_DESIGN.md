# HEROINE-EV — INFRASTRUCTURE ARCHITECTURE

**Date:** 2026-12-01

- **Local Development:** Next.js (`localhost:3000`) + Spring Boot (`localhost:8080`, `SPRING_PROFILES_ACTIVE=dev`) + PostgreSQL `HEROINE-EV` (`localhost:5432`).
- **Containerization:** Multi-stage `backend/Dockerfile` (`eclipse-temurin:21-jdk` build → `eclipse-temurin:21-jre-alpine` non-root runtime).
- **Production Topology:** TLS Edge / Reverse Proxy (Nginx/Cloudflare) → Next.js & Spring Boot containers in private network → Isolated PostgreSQL `HEROINE-EV` (private subnet, SSL required).
- **Observability & Ops:** `/actuator/health` (liveness/readiness), structured JSON logs with `X-Request-ID` MDC, automated daily PostgreSQL backups + PITR, and blue-green/tag rollback.
