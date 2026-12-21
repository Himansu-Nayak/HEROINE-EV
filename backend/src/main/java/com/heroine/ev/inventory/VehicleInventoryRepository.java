package com.heroine.ev.inventory;

import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface VehicleInventoryRepository extends JpaRepository<VehicleInventory, UUID> {
    @EntityGraph(attributePaths = {"dealer", "vehicle"})
    List<VehicleInventory> findAllByOrderByUpdatedAtDesc();

    boolean existsByDealerIdAndVehicleIdAndColorwaySlugIgnoreCase(
            UUID dealerId, UUID vehicleId, String colorwaySlug
    );

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @EntityGraph(attributePaths = {"dealer", "vehicle"})
    @Query("SELECT i FROM VehicleInventory i WHERE i.id = :id")
    Optional<VehicleInventory> findByIdForUpdate(@Param("id") UUID id);
}
