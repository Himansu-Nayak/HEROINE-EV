# HEROINE-EV — LOW-LEVEL DESIGN (LLD)

**Date:** 2026-12-01

## 1. Backend Package & Class Patterns

- **Controller Pattern (`@RestController`, `@RequestMapping("/api/v1/...")`):** Thin HTTP adapters accepting `@Valid` Request DTOs and returning `ResponseEntity<ApiResponse<T>>`. Never inject `EntityManager` or `Repository` directly.
- **DTO Pattern (Java `record`):** Immutable request/response records with Jakarta Bean Validation (`@NotBlank`, `@Email`, `@Size`, `@Pattern`).
- **Service Pattern (`@Service`):** Owns business logic and `@Transactional` boundaries; maps entities to response DTOs.
- **Repository Pattern (`JpaRepository<Entity, UUID>`):** Spring Data JPA interfaces using derived queries or parameterized JPQL.
- **Entity Design:** `@MappedSuperclass BaseEntity` providing `UUID id`, `Instant createdAt`, `Instant updatedAt` via JPA `@PrePersist` / `@PreUpdate` (or Hibernate `@CreationTimestamp`/`@UpdateTimestamp`).
- **Correlation / Request ID:** `RequestIdFilter` (`OncePerRequestFilter`) reads `X-Request-ID` (or generates a UUID), stores it in SLF4J `MDC`, and echoes `X-Request-ID` on the HTTP response.
- **Standardized Error Handling:** `@RestControllerAdvice GlobalExceptionHandler` maps validation (`400`), not found (`404`), conflict (`409`), unauthorized (`401`), forbidden (`403`), and unexpected errors (`500`) to `ApiResponse.error(code, message, details)`.
