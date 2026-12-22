package com.heroine.ev.testride;

import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface TestRideRepository extends JpaRepository<TestRideBooking, UUID> {
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT t FROM TestRideBooking t WHERE t.id = :id")
    Optional<TestRideBooking> findByIdForUpdate(@Param("id") UUID id);
    @EntityGraph(attributePaths = {"vehicle", "dealer"})
    Optional<TestRideBooking> findByPassCodeIgnoreCase(String passCode);

    @EntityGraph(attributePaths = {"vehicle", "dealer"})
    List<TestRideBooking> findAllByUserIdOrderByCreatedAtDesc(UUID userId);

    @EntityGraph(attributePaths = {"vehicle", "dealer"})
    List<TestRideBooking> findAllByOrderByCreatedAtDesc();

    @EntityGraph(attributePaths = {"vehicle", "dealer"})
    @Query("SELECT t FROM TestRideBooking t WHERE " +
           "(CAST(:status AS string) IS NULL OR t.status = CAST(:status AS string)) AND " +
           "(CAST(:q AS string) IS NULL OR LOWER(t.passCode) LIKE LOWER(CAST(:q AS string)) OR LOWER(t.fullName) LIKE LOWER(CAST(:q AS string)) OR LOWER(t.city) LIKE LOWER(CAST(:q AS string)) OR LOWER(t.locationName) LIKE LOWER(CAST(:q AS string)))")
    Page<TestRideBooking> searchAdmin(@Param("status") String status, @Param("q") String q, Pageable pageable);

    long countByStatus(String status);

    boolean existsByEmailIgnoreCaseAndVehicleIdAndSlotDateAndSlotTimeAndStatus(
            String email, UUID vehicleId, String slotDate, String slotTime, String status
    );
}
