# HEROINE-EV Backend (Java 21 + Spring Boot)

Modular monolith backend foundation for HEROINE-EV.

## Prerequisites
- Java 21 LTS
- Maven 3.9+
- Existing PostgreSQL database `HEROINE-EV`

## Local Run
1. Copy `.env.example` to `.env` (or export environment variables `DB_USERNAME`, `DB_PASSWORD`).
2. Run tests (uses H2 in PostgreSQL compatibility mode):
   ```bash
   mvn test
   ```
3. Start development server against PostgreSQL `HEROINE-EV`:
   ```bash
   mvn spring-boot:run
   ```
4. Health check: `GET http://localhost:8080/actuator/health`
5. Swagger UI (dev only): `http://localhost:8080/swagger-ui/index.html`
