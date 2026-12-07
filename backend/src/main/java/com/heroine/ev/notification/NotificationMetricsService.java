package com.heroine.ev.notification;

import org.springframework.stereotype.Service;

import java.util.concurrent.atomic.AtomicLong;

@Service
public class NotificationMetricsService {

    private final AtomicLong eventsCreated = new AtomicLong(0);
    private final AtomicLong eventsDelivered = new AtomicLong(0);
    private final AtomicLong eventsFailed = new AtomicLong(0);
    private final AtomicLong retryAttempts = new AtomicLong(0);
    private final AtomicLong totalDeliveryLatencyMs = new AtomicLong(0);
    private final AtomicLong deliverySamples = new AtomicLong(0);
    private final AtomicLong expiredReservationsProcessed = new AtomicLong(0);

    public void recordCreated() { eventsCreated.incrementAndGet(); }
    public void recordDelivered(long latencyMs) {
        eventsDelivered.incrementAndGet();
        totalDeliveryLatencyMs.addAndGet(Math.max(0, latencyMs));
        deliverySamples.incrementAndGet();
    }
    public void recordFailed() { eventsFailed.incrementAndGet(); }
    public void recordRetry() { retryAttempts.incrementAndGet(); }
    public void recordExpiredReservations(int count) {
        if (count > 0) expiredReservationsProcessed.addAndGet(count);
    }

    public Snapshot snapshot(long pendingCount, long processingCount, long deliveredCount, long failedCount, long notConfiguredCount) {
        long samples = deliverySamples.get();
        long avgLatency = samples == 0 ? 0 : totalDeliveryLatencyMs.get() / samples;
        return new Snapshot(
                eventsCreated.get(),
                eventsDelivered.get(),
                eventsFailed.get(),
                retryAttempts.get(),
                avgLatency,
                expiredReservationsProcessed.get(),
                pendingCount,
                processingCount,
                deliveredCount,
                failedCount,
                notConfiguredCount
        );
    }

    public record Snapshot(
            long sessionCreated,
            long sessionDelivered,
            long sessionFailed,
            long sessionRetries,
            long avgDeliveryLatencyMs,
            long expiredReservationsProcessed,
            long pendingQueueSize,
            long processingQueueSize,
            long totalDelivered,
            long totalFailed,
            long totalNotConfigured
    ) {}
}
