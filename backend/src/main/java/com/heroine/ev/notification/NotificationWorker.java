package com.heroine.ev.notification;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.UUID;

@Component
public class NotificationWorker {

    private final String workerId = "worker-" + UUID.randomUUID().toString().substring(0, 8);
    private final NotificationDispatcher dispatcher;

    public NotificationWorker(NotificationDispatcher dispatcher) {
        this.dispatcher = dispatcher;
    }

    @Scheduled(fixedDelayString = "${app.notifications.worker-delay-ms:15000}")
    public void pollAndProcess() {
        processBatch(25);
    }

    public int processBatch(int batchSize) {
        List<UUID> claimedIds = dispatcher.recoverAndClaimBatch(batchSize, workerId);
        for (UUID id : claimedIds) {
            dispatcher.dispatchClaimed(id);
        }
        return claimedIds.size();
    }
}
