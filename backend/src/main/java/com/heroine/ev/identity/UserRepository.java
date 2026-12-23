package com.heroine.ev.identity;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface UserRepository extends JpaRepository<User, UUID> {
    Optional<User> findByEmailIgnoreCase(String email);
    Optional<User> findByNormalizedEmail(String normalizedEmail);
    boolean existsByNormalizedEmail(String normalizedEmail);

    @EntityGraph(attributePaths = {"roles", "roles.permissions"})
    Optional<User> findWithRolesById(UUID id);

    @EntityGraph(attributePaths = {"roles", "roles.permissions"})
    Optional<User> findWithRolesByNormalizedEmail(String normalizedEmail);

    @Query("SELECT DISTINCT u FROM User u JOIN u.roles r WHERE r.code IN ('ADMIN', 'DEALER_ADMIN') AND u.status = 'ACTIVE'")
    List<User> findAllActiveStaff();

    @Query("SELECT COUNT(DISTINCT u) FROM User u JOIN u.roles r WHERE r.code = :roleCode AND u.demo = false AND u.status = 'ACTIVE'")
    long countActiveNonDemoByRoleCode(@Param("roleCode") String roleCode);

    @Query("SELECT COUNT(DISTINCT u) FROM User u JOIN u.roles r WHERE r.code = :roleCode AND u.demo = false")
    long countNonDemoByRoleCode(@Param("roleCode") String roleCode);
}
