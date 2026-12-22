package com.heroine.ev.notification.providers;

import com.heroine.ev.notification.NotificationDeliveryResult;
import com.heroine.ev.notification.NotificationEvent;
import com.heroine.ev.notification.NotificationProvider;
import com.heroine.ev.notification.NotificationTemplateService;
import jakarta.mail.internet.MimeMessage;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.MailException;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Component;

import java.util.UUID;

@Component
public class EmailNotificationProvider implements NotificationProvider {

    private final ObjectProvider<JavaMailSender> mailSenderProvider;
    private final String mailHost;
    private final String fromAddress;

    public EmailNotificationProvider(
            ObjectProvider<JavaMailSender> mailSenderProvider,
            @Value("${spring.mail.host:}") String mailHost,
            @Value("${app.notifications.email.from:}") String fromAddress
    ) {
        this.mailSenderProvider = mailSenderProvider;
        this.mailHost = mailHost == null ? "" : mailHost.trim();
        this.fromAddress = fromAddress == null ? "" : fromAddress.trim();
    }

    @Override
    public String channel() {
        return "EMAIL";
    }

    @Override
    public boolean isConfigured() {
        return !mailHost.isEmpty() && !fromAddress.isEmpty() && mailSenderProvider.getIfAvailable() != null;
    }

    @Override
    public NotificationDeliveryResult send(NotificationEvent event, NotificationTemplateService.RenderedTemplate template) {
        if (!isConfigured()) {
            return NotificationDeliveryResult.notConfigured("SMTP", "SMTP email transport is not configured");
        }
        JavaMailSender sender = mailSenderProvider.getIfAvailable();
        if (sender == null) {
            return NotificationDeliveryResult.notConfigured("SMTP", "JavaMailSender bean unavailable");
        }
        try {
            MimeMessage msg = sender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(msg, true, "UTF-8");
            helper.setFrom(fromAddress);
            helper.setTo(event.getRecipient());
            helper.setSubject(template.subject());
            helper.setText(template.plainText(), template.htmlBody());
            sender.send(msg);
            String messageId = msg.getMessageID() != null ? msg.getMessageID() : "smtp-" + UUID.randomUUID();
            return NotificationDeliveryResult.delivered("SMTP", messageId);
        } catch (MailException ex) {
            return NotificationDeliveryResult.retryableFailure("SMTP", "SMTP delivery failed: " + ex.getClass().getSimpleName());
        } catch (Exception ex) {
            return NotificationDeliveryResult.permanentFailure("SMTP", "Invalid email payload: " + ex.getClass().getSimpleName());
        }
    }
}
