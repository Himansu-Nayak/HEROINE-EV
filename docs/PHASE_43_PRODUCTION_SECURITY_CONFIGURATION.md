# PHASE 43 — PRODUCTION SECURITY CONFIGURATION

- **`application.yml` & `application-prod.yml`:** `SPRING_PROFILES_ACTIVE` defaults to `prod`; `app.security.cookie-secure: true`; `springdoc.api-docs.enabled: false`; `swagger-ui.enabled: false`; `management.endpoint.health.show-details: never`; `server.error.include-message/stacktrace/binding-errors: never`.
- **Browser Bundle Safety:** Zero backend secrets in `NEXT_PUBLIC_*`; `src/lib/api/backend-proxy.ts` runs strictly server-side.
- **Session & CSRF:** `HEROINE_SESSION` `HttpOnly` cookie, `X-Requested-With: HEROINE-EV` (`CsrfHeaderFilter`), strict CORS allowlist (`WebCorsConfig`), and safe `GlobalExceptionHandler` error envelopes.
