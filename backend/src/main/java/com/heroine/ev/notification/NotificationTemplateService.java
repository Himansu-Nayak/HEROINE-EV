package com.heroine.ev.notification;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.stereotype.Service;

@Service
public class NotificationTemplateService {

    public record RenderedTemplate(
            String templateName,
            String subject,
            String plainText,
            String htmlBody
    ) {}

    private final ObjectMapper objectMapper;

    public NotificationTemplateService(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
    }

    public RenderedTemplate render(NotificationEvent event) {
        JsonNode payload = parsePayload(event.getPayloadJson());
        String type = event.getEventType();

        return switch (type) {
            case "INQUIRY_RECEIVED" -> {
                String topic = payload.path("topic").asText("General Inquiry");
                String subject = "HEROINE-EV: We received your inquiry (" + topic + ")";
                String text = "Thank you for contacting HEROINE-EV regarding \"" + topic + "\". Reference: " + event.getEntityId() + ".";
                yield new RenderedTemplate("inquiry_received", subject, text, wrapHtml(subject, text));
            }
            case "INQUIRY_ADMIN_ALERT" -> {
                String topic = payload.path("topic").asText("New Lead");
                String subject = "HEROINE-EV CRM Alert: New Customer Inquiry (" + topic + ")";
                String text = "A new CRM lead (" + event.getEntityId() + ") was submitted under topic \"" + topic + "\".";
                yield new RenderedTemplate("inquiry_admin_alert", subject, text, wrapHtml(subject, text));
            }
            case "TEST_RIDE_BOOKED" -> {
                String passCode = payload.path("passCode").asText(event.getEntityId());
                String subject = "HEROINE-EV: Test Ride Pass " + passCode;
                String text = "Your HEROINE-EV test ride request is scheduled. Boarding Pass: " + passCode + ".";
                yield new RenderedTemplate("test_ride_booked", subject, text, wrapHtml(subject, text));
            }
            case "TEST_RIDE_STATUS_UPDATED" -> {
                String status = payload.path("status").asText("UPDATED");
                String subject = "HEROINE-EV: Test Ride " + event.getEntityId() + " is now " + status;
                String text = "Your test ride (" + event.getEntityId() + ") status has been updated to " + status + ".";
                yield new RenderedTemplate("test_ride_status_updated", subject, text, wrapHtml(subject, text));
            }
            case "RESERVATION_HELD" -> {
                String code = payload.path("reservationCode").asText(event.getEntityId());
                String subject = "HEROINE-EV: Allocation Hold " + code + " (Non-Payment)";
                String text = "Your non-payment vehicle allocation hold (" + code + ") is currently HELD. No payment has been collected.";
                yield new RenderedTemplate("reservation_held", subject, text, wrapHtml(subject, text));
            }
            case "RESERVATION_STATUS_UPDATED" -> {
                String status = payload.path("status").asText("UPDATED");
                String subject = "HEROINE-EV: Reservation " + event.getEntityId() + " status: " + status;
                String text = "Your reservation (" + event.getEntityId() + ") status is now " + status + ".";
                yield new RenderedTemplate("reservation_status_updated", subject, text, wrapHtml(subject, text));
            }
            case "RESERVATION_EXPIRED" -> {
                String subject = "HEROINE-EV: Allocation Hold " + event.getEntityId() + " Expired";
                String text = "Your non-payment allocation hold (" + event.getEntityId() + ") has expired after the 72-hour hold window.";
                yield new RenderedTemplate("reservation_expired", subject, text, wrapHtml(subject, text));
            }
            default -> {
                String subject = "HEROINE-EV Notification: " + type;
                String text = "Update for " + event.getEntityType() + " (" + event.getEntityId() + ").";
                yield new RenderedTemplate("generic_notification", subject, text, wrapHtml(subject, text));
            }
        };
    }

    private JsonNode parsePayload(String json) {
        if (json == null || json.isBlank()) return objectMapper.createObjectNode();
        try {
            return objectMapper.readTree(json);
        } catch (Exception ex) {
            return objectMapper.createObjectNode();
        }
    }

    private String wrapHtml(String title, String body) {
        String safeTitle = escapeHtml(title);
        String safeBody = escapeHtml(body);
        return "<div style=\"font-family:Inter,Arial,sans-serif;background:#111111;color:#FFFFFF;padding:24px;border-radius:12px;\">"
                + "<h2 style=\"color:#16A66A;margin:0 0 12px 0;\">" + safeTitle + "</h2>"
                + "<p style=\"color:#E5E5E5;line-height:1.5;margin:0;\">" + safeBody + "</p>"
                + "</div>";
    }

    private String escapeHtml(String s) {
        return s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;");
    }
}
