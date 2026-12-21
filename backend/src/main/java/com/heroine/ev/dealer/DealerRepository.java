package com.heroine.ev.dealer;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface DealerRepository extends JpaRepository<Dealer, UUID> {
    List<Dealer> findAllByActiveTrueOrderByCityAscNameAsc();
    List<Dealer> findAllByActiveTrueAndCityIgnoreCaseOrderByNameAsc(String city);
    Optional<Dealer> findBySlugAndActiveTrue(String slug);
    Optional<Dealer> findBySlugIgnoreCase(String slug);
    long countByActiveTrue();

    @Query("SELECT d FROM Dealer d WHERE " +
           "(CAST(:city AS string) IS NULL OR LOWER(d.city) = LOWER(CAST(:city AS string))) AND " +
           "(:active IS NULL OR d.active = :active) AND " +
           "(CAST(:q AS string) IS NULL OR LOWER(d.name) LIKE LOWER(CAST(:q AS string)) OR LOWER(d.address) LIKE LOWER(CAST(:q AS string)) OR LOWER(d.slug) LIKE LOWER(CAST(:q AS string))) " +
           "ORDER BY d.city ASC, d.name ASC")
    List<Dealer> searchAdmin(@Param("city") String city, @Param("active") Boolean active, @Param("q") String q);
}
