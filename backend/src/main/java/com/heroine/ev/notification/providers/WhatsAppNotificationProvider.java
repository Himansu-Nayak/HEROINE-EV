package com.heroine.ev.notification.providers;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.heroine.ev.notification.NotificationDeliveryResult;
import com.heroine.ev.notification.NotificationEvent;
import com.heroine.ev.notification.NotificationProvider;
import com.heroine.ev.notification.NotificationTemplateService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.List;
import java.util.Map;

@Component
public class WhatsAppNotificationProvider implements NotificationProvider {

    private final ObjectMapper objectMapper;
    private final String accessToken;
    private final String phoneNumberId;
    private final String apiBaseUrl;
    private final HttpClient httpClient;

    public WhatsAppNotificationProvider(
            ObjectMapper objectMapper,
            @Value("${app.notifications.whatsapp.access-token:}") String accessToken,
            @Value("${app.notifications.whatsapp.phone-number-id:}") String phoneNumberId,
            @Value("${app.notifications.whatsapp.api-base-url:https://graph.facebook.com/v21.0}") String apiBaseUrl
    ) {
        this.objectMapper = objectMapper;
        this.accessToken = accessToken == null ? "" : accessToken.trim();
        this.phoneNumberId = phoneNumberId == null ? "" : phoneNumberId.trim();
        this.apiBaseUrl = apiBaseUrl == null ? "https://graph.facebook.com/v21.0" : apiBaseUrl.trim();
        this.httpClient = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).build();
    }

    @Override
    public String channel() {
        return "WHATSAPP";
    }

    @Override
    public boolean isConfigured() {
        return !accessToken.isEmpty() && !phoneNumberId.isEmpty();
    }

    @Override
    public NotificationDeliveryResult send(NotificationEvent event, NotificationTemplateService.RenderedTemplate template) {
        if (!isConfigured()) {
            return NotificationDeliveryResult.notConfigured(
                    "META_WHATSAPP_CLOUD",
                    "WhatsApp Business Cloud API credentials are not configured"
            );
        }
        String normalizedRecipient = normalizePhone(event.getRecipient());
        if (normalizedRecipient == null) {
            return NotificationDeliveryResult.permanentFailure("META_WHATSAPP_CLOUD", "Invalid WhatsApp recipient phone");
        }
        try {
            Map<String, Object> body = Map.of(
                    "messaging_product", "whatsapp",
                    "to", normalizedRecipient,
                    "type", "template",
                    "template", Map.of(
                            "name", template.templateName(),
                            "language", Map.of("code", "en"),
                            "components", List.of()
                    )
            );
            String json = objectMapper.writeValueAsString(body);
            HttpRequest req = HttpRequest.newBuilder()
                    .uri(URI.create(apiBaseUrl + "/" + phoneNumberId + "/messages"))
                    .timeout(Duration.ofSeconds(10))
                    .header("Authorization", "Bearer " + accessToken)
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(json))
                    .build();
            HttpResponse<String> resp = httpClient.send(req, HttpResponse.BodyHandlers.ofString());
            if (resp.statusCode() >= 200 && resp.statusCode() < 300) {
                var tree = objectMapper.readTree(resp.body());
                String msgId = tree.path("messages").path(0).path("id").asText("wa-" + event.getId());
                return NotificationDeliveryResult.delivered("META_WHATSAPP_CLOUD", msgId);
            }
            if (resp.statusCode() >= 500 || resp.statusCode() == 429) {
                return NotificationDeliveryResult.retryableFailure("META_WHATSAPP_CLOUD", "HTTP " + resp.statusCode());
            }
            return NotificationDeliveryResult.permanentFailure("META_WHATSAPP_CLOUD", "HTTP " + resp.statusCode());
        } catch (Exception ex) {
            return NotificationDeliveryResult.retryableFailure("META_WHATSAPP_CLOUD", "Transport error: " + ex.getClass().getSimpleName());
        }
    }

    public static String normalizePhone(String raw) {
        if (raw == null) return null;
        String digits = raw.replaceAll("[^0-9]", "");
        if (digits.length() == 10) return "91" + digits;
        if (digits.length() >= 11 && digits.length() <= 15) return digits;
        return null;
    }
}
