# PHASE 43 — EVIDENCE RECONCILIATION

## 1. JaCoCo Branch Coverage Progression (Accurate Delta)
- **Phase 40:** `238 / 551` branches (`43.19%`)
- **Phase 41:** `270 / 555` branches (`48.65%`) → **`+32` branches** vs Phase 40
- **Phase 42:** `322 / 555` branches (`58.02%`) → **`+52` branches** vs Phase 41 (`+84` branches total vs Phase 40; `85.85%` instructions, `88.14%` lines, `82.34%` methods across `117` classes).

## 2. Verification Layer Distinction
- **Maven JaCoCo Coverage:** Instrumented H2 unit/MockMvc integration tests (`36/36`), including mocked `JavaMailSender` & local `HttpServer` in `Phase42NotificationAndSecurityTest`.
- **Standalone Full-Stack E2E (`tests/phase37_fullstack_e2e.mjs`):** Uninstrumented Spring Boot + PostgreSQL 17 + Next.js + Playwright + Local SMTP Sink (`127.0.0.1:2525`). Not counted in JaCoCo percentages.
- **Live Provider Verification:** Live Resend, DLT SMS/WhatsApp, and Payment Gateway remain **BLOCKED** pending owner credentials.
