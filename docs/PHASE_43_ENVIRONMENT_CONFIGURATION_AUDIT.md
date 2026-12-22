# PHASE 43 — ENVIRONMENT CONFIGURATION AUDIT

| Variable | Module | Required | Safe Default / Missing Behavior | Secret? |
|---|---|---|---|---|
| `SPRING_PROFILES_ACTIVE` | Backend (`application.yml`) | Recommended | Defaults to **`prod`** (safe fail-closed) | No |
| `DB_HOST`, `DB_PORT`, `DB_NAME` | Backend | Yes | `localhost`, `5432`, `HEROINE-EV` | No |
| `DB_USERNAME`, `DB_PASSWORD` | Backend | Yes | Empty (`""`) — fails startup if missing | **Yes** |
| `APP_CORS_ALLOWED_ORIGINS` | Backend (`WebCorsConfig`) | Yes | `http://localhost:3000` | No |
| `app.security.cookie-secure` | Backend (`application-prod.yml`) | Prod: `true` | `true` in `prod` | No |
| `spring.mail.host`, `app.notifications.email.from` | Backend (`ProdEmailService`) | Optional | Empty → explicit `NOT_CONFIGURED` queue | No / Auth **Yes** |
| `app.notifications.sms.*`, `whatsapp.*` | Backend providers | Optional | Empty → explicit `NOT_CONFIGURED` result | **Yes** |
| `app.notifications.webhook-secret` | `NotificationWebhookController` | Webhook | Empty → rejects all webhooks (`401`) | **Yes** |
| `NEXT_PUBLIC_API_BASE_URL`, `NEXT_PUBLIC_SITE_URL` | Frontend (`configuration.ts`) | Yes | `http://localhost:8080/api/v1`, `http://localhost:3000` | No (public) |
| `application-test.yml` isolation | Test profile only | Test only | `worker-delay-ms: 600000` active **only** under `test` profile | No |
