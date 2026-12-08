package com.heroine.ev.notification;

public record NotificationDeliveryResult(
        DeliveryOutcome outcome,
        String providerName,
        String providerMessageId,
        String failureReason
) {
    public enum DeliveryOutcome {
        DELIVERED,
        FAILED_RETRYABLE,
        FAILED_PERMANENT,
        NOT_CONFIGURED
    }

    public static NotificationDeliveryResult delivered(String providerName, String messageId) {
        return new NotificationDeliveryResult(DeliveryOutcome.DELIVERED, providerName, messageId, null);
    }

    public static NotificationDeliveryResult retryableFailure(String providerName, String reason) {
        return new NotificationDeliveryResult(DeliveryOutcome.FAILED_RETRYABLE, providerName, null, reason);
    }

    public static NotificationDeliveryResult permanentFailure(String providerName, String reason) {
        return new NotificationDeliveryResult(DeliveryOutcome.FAILED_PERMANENT, providerName, null, reason);
    }

    public static NotificationDeliveryResult notConfigured(String providerName, String reason) {
        return new NotificationDeliveryResult(DeliveryOutcome.NOT_CONFIGURED, providerName, null, reason);
    }
}
