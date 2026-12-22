package com.heroine.ev.notification;

import com.heroine.ev.common.exception.UnauthorizedException;
import com.heroine.ev.common.response.ApiResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Instant;
import java.util.HexFormat;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/webhooks/notifications")
public class NotificationWebhookController {

    public record DeliveryWebhookPayload(
            String providerMessageId,
            String status,
            String failureReason
    ) {}

    private final NotificationEventRepository repository;
    private final String webhookSecret;

    public NotificationWebhookController(
            NotificationEventRepository repository,
            @Value("${app.notifications.webhook-secret:}") String webhookSecret
    ) {
        this.repository = repository;
        this.webhookSecret = webhookSecret == null ? "" : webhookSecret.trim();
    }

    @PostMapping("/{provider}")
    @Transactional
    public ApiResponse<Map<String, String>> handleCallback(
            @PathVariable String provider,
            @RequestHeader(value = "X-Webhook-Signature", required = false) String signature,
            @RequestBody String rawBody
    ) {
        if (webhookSecret.isEmpty() || !verifyHmac(rawBody, signature, webhookSecret)) {
            throw new UnauthorizedException("Invalid webhook signature");
        }

        DeliveryWebhookPayload payload;
        try {
            payload = new com.fasterxml.jackson.databind.ObjectMapper()
                    .readValue(rawBody, DeliveryWebhookPayload.class);
        } catch (Exception ex) {
            return ApiResponse.ok(Map.of("status", "ignored"));
        }

        if (payload.providerMessageId() == null || payload.providerMessageId().isBlank()) {
            return ApiResponse.ok(Map.of("status", "ignored"));
        }

        var opt = repository.findByProviderMessageId(payload.providerMessageId().trim());
        if (opt.isEmpty()) {
            return ApiResponse.ok(Map.of("status", "unknown_message_id"));
        }

        NotificationEvent ev = opt.get();
        String expectedChannel = switch (provider.trim().toLowerCase()) {
            case "resend", "smtp", "email" -> "EMAIL";
            case "sms" -> "SMS";
            case "whatsapp" -> "WHATSAPP";
            default -> "";
        };
        if (expectedChannel.isEmpty() || !expectedChannel.equalsIgnoreCase(ev.getChannel())) {
            return ApiResponse.ok(Map.of("status", "ignored_channel_mismatch", "provider", provider));
        }

        String next = payload.status() == null ? "" : payload.status().trim().toUpperCase();
        // Idempotent handling: do not downgrade an already DELIVERED event
        if ("DELIVERED".equals(ev.getStatus())) {
            return ApiResponse.ok(Map.of("status", "already_delivered", "provider", provider));
        }

        if ("DELIVERED".equals(next)) {
            ev.setStatus("DELIVERED");
            ev.setDeliveredAt(Instant.now());
            ev.setFailureReason(null);
        } else if ("FAILED".equals(next)) {
            ev.setStatus("FAILED");
            ev.setFailureReason(payload.failureReason() != null ? payload.failureReason() : "Provider reported delivery failure");
        }
        repository.save(ev);
        return ApiResponse.ok(Map.of("status", ev.getStatus(), "provider", provider));
    }

    public static boolean verifyHmac(String payload, String providedHex, String secret) {
        if (providedHex == null || providedHex.isBlank()) return false;
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            byte[] expected = mac.doFinal(payload.getBytes(StandardCharsets.UTF_8));
            String expectedHex = HexFormat.of().formatHex(expected);
            return MessageDigest.isEqual(
                    expectedHex.getBytes(StandardCharsets.UTF_8),
                    providedHex.trim().toLowerCase().getBytes(StandardCharsets.UTF_8)
            );
        } catch (Exception ex) {
            return false;
        }
    }
}
