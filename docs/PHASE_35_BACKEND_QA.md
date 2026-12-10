# PHASE 35 — BACKEND QA REPORT

- **Build (`cd backend; mvn package -DskipTests -q`):** Exit `0`.
- **Maven Test Suite (`cd backend; mvn test -q`):** Exit `0` (all unit & integration suites including `AuthSecurityIntegrationTest`, `Phase18AdminOperationsIntegrationTest`, `Phase19NotificationIntegrationTest`, `Phase36SecurityRegressionTest`, and `SecurityVerificationTest`).
- **Live Spring Boot + PostgreSQL 17 Full-Stack Run:** Verified `/actuator/health` (`UP`), `AuthController`, `ReservationController`, `TestRideController`, `InquiryController`, `AdminController`, `ProdEmailService`, and `NotificationWorker`.
