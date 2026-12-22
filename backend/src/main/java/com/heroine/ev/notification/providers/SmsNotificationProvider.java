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
import java.util.Map;

@Component
public class SmsNotificationProvider implements NotificationProvider {

    private final ObjectMapper objectMapper;
    private final String apiUrl;
    private final String apiKey;
    private final String senderId;
    private final HttpClient httpClient;

    public SmsNotificationProvider(
            ObjectMapper objectMapper,
            @Value("${app.notifications.sms.api-url:}") String apiUrl,
            @Value("${app.notifications.sms.api-key:}") String apiKey,
            @Value("${app.notifications.sms.sender-id:HRNEV}") String senderId
    ) {
        this.objectMapper = objectMapper;
        this.apiUrl = apiUrl == null ? "" : apiUrl.trim();
        this.apiKey = apiKey == null ? "" : apiKey.trim();
        this.senderId = senderId == null ? "HRNEV" : senderId.trim();
        this.httpClient = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).build();
    }

    @Override
    public String channel() {
        return "SMS";
    }

    @Override
    public boolean isConfigured() {
        return !apiUrl.isEmpty() && !apiKey.isEmpty();
    }

    @Override
    public NotificationDeliveryResult send(NotificationEvent event, NotificationTemplateService.RenderedTemplate template) {
        if (!isConfigured()) {
            return NotificationDeliveryResult.notConfigured("SMS_GATEWAY", "SMS gateway credentials are not configured");
        }
        String phone = normalizePhone(event.getRecipient());
        if (phone == null) {
            return NotificationDeliveryResult.permanentFailure("SMS_GATEWAY", "Invalid SMS phone number");
        }
        String text = template.plainText();
        if (text.length() > 320) {
            text = text.substring(0, 317) + "...";
        }
        try {
            String json = objectMapper.writeValueAsString(Map.of(
                    "to", phone,
                    "senderId", senderId,
                    "message", text
            ));
            HttpRequest req = HttpRequest.newBuilder()
                    .uri(URI.create(apiUrl))
                    .timeout(Duration.ofSeconds(10))
                    .header("Authorization", "Bearer " + apiKey)
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(json))
                    .build();
            HttpResponse<String> resp = httpClient.send(req, HttpResponse.BodyHandlers.ofString());
            if (resp.statusCode() >= 200 && resp.statusCode() < 300) {
                return NotificationDeliveryResult.delivered("SMS_GATEWAY", "sms-" + event.getId());
            }
            if (resp.statusCode() >= 500 || resp.statusCode() == 429) {
                return NotificationDeliveryResult.retryableFailure("SMS_GATEWAY", "HTTP " + resp.statusCode());
            }
            return NotificationDeliveryResult.permanentFailure("SMS_GATEWAY", "HTTP " + resp.statusCode());
        } catch (Exception ex) {
            return NotificationDeliveryResult.retryableFailure("SMS_GATEWAY", "Transport error: " + ex.getClass().getSimpleName());
        }
    }

    public static String normalizePhone(String raw) {
        if (raw == null) return null;
        String digits = raw.replaceAll("[^0-9]", "");
        if (digits.length() == 10) return "+91" + digits;
        if (digits.length() >= 11 && digits.length() <= 15) return "+" + digits;
        return null;
    }
}
