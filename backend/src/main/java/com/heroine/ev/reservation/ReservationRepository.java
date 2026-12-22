package com.heroine.ev.reservation;

import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ReservationRepository extends JpaRepository<Reservation, UUID> {
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT r FROM Reservation r WHERE r.id = :id")
    Optional<Reservation> findByIdForUpdate(@Param("id") UUID id);
    @EntityGraph(attributePaths = {"vehicle"})
    List<Reservation> findAllByUserIdOrderByCreatedAtDesc(UUID userId);

    @EntityGraph(attributePaths = {"vehicle"})
    List<Reservation> findAllByOrderByCreatedAtDesc();

    @EntityGraph(attributePaths = {"vehicle"})
    @Query("SELECT r FROM Reservation r WHERE " +
           "(:status IS NULL OR r.status = :status) AND " +
           "(:q IS NULL OR LOWER(r.reservationCode) LIKE :q OR LOWER(r.fullName) LIKE :q OR LOWER(r.city) LIKE :q)")
    Page<Reservation> searchAdmin(@Param("status") String status, @Param("q") String q, Pageable pageable);

    long countByStatus(String status);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT r FROM Reservation r WHERE r.status = :status AND r.holdExpiresAt < :cutoff")
    List<Reservation> findAllByStatusAndHoldExpiresAtBeforeForUpdate(@Param("status") String status, @Param("cutoff") Instant cutoff);

    List<Reservation> findAllByStatusAndHoldExpiresAtBefore(String status, Instant cutoff);

    boolean existsByEmailIgnoreCaseAndVehicleIdAndColorwaySlugAndStatusIn(
            String email, UUID vehicleId, String colorwaySlug, List<String> statuses
    );
}
