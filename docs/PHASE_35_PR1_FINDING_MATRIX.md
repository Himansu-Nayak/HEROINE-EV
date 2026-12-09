# HEROINE-EV — Phase 35: PR #1 29-Thread Review Finding Matrix

| # | GitHub Comment ID | File | Summary | Disposition |
| --- | --- | --- | --- | --- |
| 1 | `4830947635` | `AuthService.java` | Suspended users reactivated via lockout | **FIXED** (Status checked before failure counter) |
| 2 | `4830947643` | `SessionResolverService.java` | Revoked sessions race with `lastUsedAt` save | **FIXED** (`touchLastUsedIfActive` atomic update) |
| 3 | `4830947652` | `application-prod.yml` | Production profile/default profile safety | **FIXED** (`application.yml` defaults to `prod`) |
| 4 | `4830947660` | `ProdEmailService.java` | Silent email failure when SMTP unconfigured/fails | **FIXED** (Queues durable `NotificationEvent`) |
| 5 | `4830947833` | `AdminController.java` | Dealer admin privilege escalation | **FIXED** (`hasAnyRole('ADMIN','SUPER_ADMIN')`) |
| 6 | `4830947670` | `AuthService.java` | Old reset tokens remain valid after reset | **FIXED** (`invalidateAllUnusedForUser`) |
| 7 | `4830947683` | `V2__create_customer_tables.sql` | Column/constraint review (already-applied Flyway) | **DEFERRED** (Do not edit applied `V2`) |
| 8 | `4830947688` | `TestRideService.java` | Guessable 4-digit pass codes | **FIXED** (`SecureRandom` 5-byte hex token) |
| 9 | `4830947698` | `TestRideService.java` | Duplicate slot booking | **VERIFIED** (`existsByEmailIgnoreCaseAnd...` + `V7`) |
| 10 | `4830947711` | `ReservationService.java` | Customer ownership / reservation hold | **VERIFIED** (Enhanced in PR #2 `V13`) |
| 11 | `4830947712` | `CrmService.java` | Lead duplicate/status handling | **VERIFIED** (`CrmService` transactional persistence) |
| 12 | `4830947716` | `NotificationWebhookController.java` | Cross-provider callback mutation | **FIXED** (`expectedChannel` check) |
| 13 | `4830947722` | `WhatsAppNotificationProvider.java` | Failed WhatsApp provider handling | **BLOCKED (Owner)** (WhatsApp Business onboarding) |
| 14 | `4830947730` | `NotificationEventService.java` | Manual retry attempt tracking | **VERIFIED** (`requeueForRetry` increments & audits) |
| 15 | `4830947751` | `NotificationEventService.java` | Duplicate delivery risk | **VERIFIED** (`idempotencyKey` unique constraint) |
| 16 | `4830947761` | `admin/dealers/page.tsx` | Dealer UI management | **VERIFIED** (Server RBAC enforced in PR #2) |
| 17 | `4830947768` | `DealerDetailClient.tsx` | Long text/layout handling | **INFORMATIONAL** |
| 18 | `4830947783` | `VehicleModelDetailClient.tsx` | Configurator/model detail | **VERIFIED** (Expanded in PR #2) |
| 19 | `4830947797` | `V3__create_vehicle_catalog_tables.sql` | Catalog schema (already applied) | **DEFERRED** (Do not edit applied `V3`) |
| 20 | `4830947818` | `MotionPrimitives.tsx` | Motion accessibility | **VERIFIED** (Refactored in Phase 19/19.1 PR #2) |
| 21 | `4830947825` | `src/lib/api/client.ts` | API client error/timeout handling | **VERIFIED** (`api_client.test.mjs` 4/4) |
| 22 | `4830947842` | `TestRideService.java` | Pass lookup enumeration | **FIXED** (`pass-lookup:<ip>` rate limiting) |
| 23 | `4830947854` | `RateLimiterService.java` | Unbounded rate-limiter map growth | **FIXED** (`MAX_BUCKETS = 10_000` pruning) |
| 24 | `4830947866` | `application.yml` | Insecure default `dev` Spring profile | **FIXED** (`SPRING_PROFILES_ACTIVE:prod`) |
| 25 | `4830947810` | `src/data/navigation.ts` | Menu links | **INFORMATIONAL** |
| 26 | `4830947874` | `AuthService.java` | Registration conflict message | **VERIFIED** (Returns generic conflict) |
| 27 | `4830965827` | `TestRideService.java` | P1 high-entropy boarding-pass token | **FIXED** (10-hex-char `SecureRandom` token) |
| 28 | `4830965839` | `verify-email/page.tsx` | P2 read `?token=` from emailed link | **FIXED** (`useSearchParams` + `replaceState`) |
| 29 | `4830965847` | `settings/page.tsx` | P2 clear client auth state after `logoutAll` | **FIXED** (`await refreshUser()`) |
