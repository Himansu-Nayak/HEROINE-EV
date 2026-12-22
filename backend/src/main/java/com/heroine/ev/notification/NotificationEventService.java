package com.heroine.ev.notification;

import com.heroine.ev.common.audit.AuditService;
import com.heroine.ev.common.exception.BadRequestException;
import com.heroine.ev.common.exception.ResourceNotFoundException;
import com.heroine.ev.common.response.PageResponse;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.UUID;

@Service
public class NotificationEventService {

    private final NotificationEventRepository repository;
    private final AuditService auditService;
    private final NotificationMetricsService metricsService;

    public NotificationEventService(
            NotificationEventRepository repository,
            AuditService auditService,
            NotificationMetricsService metricsService
    ) {
        this.repository = repository;
        this.auditService = auditService;
        this.metricsService = metricsService;
    }

    @Transactional(propagation = Propagation.REQUIRED)
    public NotificationEvent queue(
            String eventType,
            String channel,
            String recipient,
            String entityType,
            String entityId,
            String payloadJson
    ) {
        return queueWithIdempotency(eventType, channel, recipient, entityType, entityId, payloadJson, null);
    }

    @Transactional(propagation = Propagation.REQUIRED)
    public NotificationEvent queueWithIdempotency(
            String eventType,
            String channel,
            String recipient,
            String entityType,
            String entityId,
            String payloadJson,
            String idempotencyKey
    ) {
        if (idempotencyKey != null && !idempotencyKey.isBlank()) {
            var existing = repository.findByIdempotencyKey(idempotencyKey.trim());
            if (existing.isPresent()) {
                return existing.get();
            }
        }
        NotificationEvent ev = new NotificationEvent();
        ev.setEventType(eventType);
        ev.setChannel(channel);
        ev.setRecipient(recipient);
        ev.setEntityType(entityType);
        ev.setEntityId(entityId);
        ev.setPayloadJson(payloadJson != null && payloadJson.length() > 1500 ? payloadJson.substring(0, 1500) : payloadJson);
        ev.setIdempotencyKey(idempotencyKey != null && !idempotencyKey.isBlank() ? idempotencyKey.trim() : null);
        ev.setStatus("PENDING");
        ev = repository.save(ev);
        metricsService.recordCreated();
        return ev;
    }

    @Transactional(propagation = Propagation.REQUIRED)
    public NotificationEvent queueNonRetryableFailure(
            String eventType,
            String channel,
            String recipient,
            String entityType,
            String entityId,
            String payloadJson,
            String failureReason
    ) {
        NotificationEvent ev = new NotificationEvent();
        ev.setEventType(eventType);
        ev.setChannel(channel);
        ev.setRecipient(recipient);
        ev.setEntityType(entityType);
        ev.setEntityId(entityId);
        ev.setPayloadJson(payloadJson != null && payloadJson.length() > 1500 ? payloadJson.substring(0, 1500) : payloadJson);
        ev.setStatus("FAILED");
        ev.setAttemptCount(1);
        ev.setMaxAttempts(1);
        ev.setLastAttemptAt(Instant.now());
        ev.setNextRetryAt(null);
        ev.setFailureReason(failureReason != null && failureReason.length() > 500 ? failureReason.substring(0, 500) : failureReason);
        ev = repository.save(ev);
        metricsService.recordCreated();
        return ev;
    }

    @Transactional(readOnly = true)
    public PageResponse<NotificationEvent> searchAdmin(String status, String channel, String q, int page, int size) {
        String normStatus = (status == null || status.isBlank()) ? null : status.trim().toUpperCase();
        String normChannel = (channel == null || channel.isBlank()) ? null : channel.trim().toUpperCase();
        String normQ = (q == null || q.isBlank()) ? null : "%" + q.trim().toLowerCase() + "%";
        int safeSize = Math.min(Math.max(size, 1), 100);
        int safePage = Math.max(page, 0);
        return PageResponse.from(
                repository.searchAdmin(normStatus, normChannel, normQ,
                        PageRequest.of(safePage, safeSize, Sort.by(Sort.Direction.DESC, "createdAt")))
        );
    }

    @Transactional
    public NotificationEvent requeueForRetry(UUID id, UUID actorId) {
        NotificationEvent ev = repository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Notification event not found"));
        if ("DELIVERED".equals(ev.getStatus()) || "SENT".equals(ev.getStatus())) {
            throw new BadRequestException("Cannot retry an already delivered notification");
        }
        ev.setLastAttemptAt(Instant.now());
        ev.setNextRetryAt(null);
        ev.setClaimedAt(null);
        ev.setClaimedBy(null);
        ev.setStatus("PENDING");
        ev.setFailureReason(null);
        ev = repository.save(ev);
        metricsService.recordRetry();
        auditService.log(actorId, "NOTIFICATION_RETRIED", "NOTIFICATION_EVENT",
                ev.getId().toString(), "Re-queued for retry (attempts so far=" + ev.getAttemptCount() + ")");
        return ev;
    }
}
