package com.heroine.ev.notification;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class NotificationDispatcher {

    private static final Logger log = LoggerFactory.getLogger(NotificationDispatcher.class);

    private final NotificationEventRepository repository;
    private final NotificationTemplateService templateService;
    private final NotificationMetricsService metricsService;
    private final Map<String, NotificationProvider> providersByChannel;

    public NotificationDispatcher(
            NotificationEventRepository repository,
            NotificationTemplateService templateService,
            NotificationMetricsService metricsService,
            List<NotificationProvider> providers
    ) {
        this.repository = repository;
        this.templateService = templateService;
        this.metricsService = metricsService;
        this.providersByChannel = providers.stream()
                .collect(Collectors.toMap(p -> p.channel().toUpperCase(), Function.identity()));
    }

    @Transactional
    public List<UUID> recoverAndClaimBatch(int batchSize, String workerId) {
        Instant now = Instant.now();
        repository.recoverStaleProcessing(now.minus(5, ChronoUnit.MINUTES));
        List<NotificationEvent> due = repository.findDueEvents(now, org.springframework.data.domain.PageRequest.of(0, batchSize));
        List<UUID> claimedIds = new java.util.ArrayList<>();
        for (NotificationEvent ev : due) {
            if (repository.claimForProcessing(ev.getId(), now, workerId) == 1) {
                claimedIds.add(ev.getId());
            }
        }
        return claimedIds;
    }

    @Transactional
    public void dispatchClaimed(UUID eventId) {
        NotificationEvent event = repository.findById(eventId).orElse(null);
        if (event == null || !"PROCESSING".equals(event.getStatus())) {
            return;
        }

        long startMs = System.currentTimeMillis();
        NotificationProvider provider = providersByChannel.get(event.getChannel().toUpperCase());
        NotificationDeliveryResult result;
        if (provider == null) {
            result = NotificationDeliveryResult.notConfigured("NONE", "No provider registered for channel " + event.getChannel());
        } else {
            var template = templateService.render(event);
            result = provider.send(event, template);
        }

        Instant now = Instant.now();
        int nextAttempt = event.getAttemptCount() + 1;
        event.setAttemptCount(nextAttempt);
        event.setLastAttemptAt(now);
        event.setProviderName(result.providerName());
        event.setClaimedAt(null);
        event.setClaimedBy(null);

        switch (result.outcome()) {
            case DELIVERED -> {
                event.setStatus("DELIVERED");
                event.setProviderMessageId(result.providerMessageId());
                event.setDeliveredAt(now);
                event.setProcessedAt(now);
                event.setFailureReason(null);
                event.setNextRetryAt(null);
                metricsService.recordDelivered(System.currentTimeMillis() - startMs);
                log.info("Notification delivered: id={} channel={} type={} provider={}",
                        event.getId(), event.getChannel(), event.getEventType(), result.providerName());
            }
            case NOT_CONFIGURED -> {
                event.setStatus("NOT_CONFIGURED");
                event.setFailureReason(result.failureReason());
                event.setNextRetryAt(null);
                log.info("Notification skipped (provider not configured): id={} channel={} type={}",
                        event.getId(), event.getChannel(), event.getEventType());
            }
            case FAILED_RETRYABLE -> {
                metricsService.recordFailed();
                event.setFailureReason(result.failureReason());
                if (nextAttempt >= event.getMaxAttempts()) {
                    event.setStatus("DEAD_LETTER");
                    event.setNextRetryAt(null);
                    log.warn("Notification moved to DEAD_LETTER after {} attempts: id={}", nextAttempt, event.getId());
                } else {
                    long backoffSeconds = 30L * (1L << Math.min(nextAttempt - 1, 6));
                    event.setStatus("FAILED");
                    event.setNextRetryAt(now.plus(backoffSeconds, ChronoUnit.SECONDS));
                    metricsService.recordRetry();
                    log.warn("Notification failed (retryable): id={} attempt={}/{} nextRetryAt={}",
                            event.getId(), nextAttempt, event.getMaxAttempts(), event.getNextRetryAt());
                }
            }
            case FAILED_PERMANENT -> {
                metricsService.recordFailed();
                event.setStatus("DEAD_LETTER");
                event.setFailureReason(result.failureReason());
                event.setNextRetryAt(null);
                log.error("Notification permanent failure: id={} reason={}", event.getId(), result.failureReason());
            }
        }
        repository.save(event);
    }

    public Map<String, Boolean> getProviderConfigurationStatus() {
        return providersByChannel.entrySet().stream()
                .collect(Collectors.toMap(Map.Entry::getKey, e -> e.getValue().isConfigured()));
    }
}
