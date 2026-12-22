package com.heroine.ev.notification;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface NotificationEventRepository extends JpaRepository<NotificationEvent, UUID> {
    List<NotificationEvent> findTop50ByOrderByCreatedAtDesc();

    Optional<NotificationEvent> findByIdempotencyKey(String idempotencyKey);
    Optional<NotificationEvent> findByProviderMessageId(String providerMessageId);

    @Query("SELECT n FROM NotificationEvent n WHERE " +
           "(:status IS NULL OR n.status = :status) AND " +
           "(:channel IS NULL OR n.channel = :channel) AND " +
           "(:q IS NULL OR LOWER(n.eventType) LIKE :q OR LOWER(n.entityId) LIKE :q OR LOWER(n.recipient) LIKE :q)")
    Page<NotificationEvent> searchAdmin(
            @Param("status") String status,
            @Param("channel") String channel,
            @Param("q") String q,
            Pageable pageable
    );

    @Query("SELECT n FROM NotificationEvent n WHERE " +
           "(n.status = 'PENDING' OR (n.status = 'FAILED' AND n.attemptCount < n.maxAttempts)) " +
           "AND (n.nextRetryAt IS NULL OR n.nextRetryAt <= :now) " +
           "ORDER BY n.createdAt ASC")
    List<NotificationEvent> findDueEvents(@Param("now") Instant now, Pageable pageable);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("UPDATE NotificationEvent n SET n.status = 'PROCESSING', n.claimedAt = :now, n.claimedBy = :workerId " +
           "WHERE n.id = :id AND n.status IN ('PENDING', 'FAILED')")
    int claimForProcessing(@Param("id") UUID id, @Param("now") Instant now, @Param("workerId") String workerId);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("UPDATE NotificationEvent n SET n.status = 'FAILED', n.failureReason = 'Worker lease expired' " +
           "WHERE n.status = 'PROCESSING' AND n.claimedAt < :staleBefore")
    int recoverStaleProcessing(@Param("staleBefore") Instant staleBefore);

    long countByStatus(String status);
}
