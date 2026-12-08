package com.heroine.ev.notification;

public interface NotificationProvider {
    String channel();
    boolean isConfigured();
    NotificationDeliveryResult send(NotificationEvent event, NotificationTemplateService.RenderedTemplate template);
}
