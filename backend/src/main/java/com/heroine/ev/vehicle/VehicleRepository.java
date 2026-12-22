package com.heroine.ev.vehicle;

import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface VehicleRepository extends JpaRepository<Vehicle, UUID> {
    List<Vehicle> findAllByActiveTrueOrderByBasePriceInrAsc();
    List<Vehicle> findAllByOrderByBasePriceInrAsc();
    Optional<Vehicle> findBySlugAndActiveTrue(String slug);
    boolean existsBySlugIgnoreCase(String slug);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT v FROM Vehicle v WHERE v.slug = :slug AND v.active = true")
    Optional<Vehicle> findBySlugAndActiveTrueForUpdate(@Param("slug") String slug);
}
