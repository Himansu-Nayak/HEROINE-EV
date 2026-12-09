package com.heroine.ev.notification;

import jakarta.mail.internet.MimeMessage;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Profile;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;

@Service
@Profile("!dev & !test")
public class ProdEmailService implements EmailService {

    private static final Logger log = LoggerFactory.getLogger(ProdEmailService.class);

    private final ObjectProvider<JavaMailSender> mailSenderProvider;
    private final NotificationEventService notificationEventService;
    private final String mailHost;
    private final String fromAddress;
    private final String siteUrl;

    public ProdEmailService(
            ObjectProvider<JavaMailSender> mailSenderProvider,
            NotificationEventService notificationEventService,
            @Value("${spring.mail.host:}") String mailHost,
            @Value("${app.notifications.email.from:}") String fromAddress,
            @Value("${app.site-url:https://heroineev.com}") String siteUrl
    ) {
        this.mailSenderProvider = mailSenderProvider;
        this.notificationEventService = notificationEventService;
        this.mailHost = mailHost == null ? "" : mailHost.trim();
        this.fromAddress = fromAddress == null ? "" : fromAddress.trim();
        this.siteUrl = siteUrl == null ? "https://heroineev.com" : siteUrl.trim();
    }

    public boolean isConfigured() {
        return !mailHost.isEmpty() && !fromAddress.isEmpty() && mailSenderProvider.getIfAvailable() != null;
    }

    @Override
    public void sendVerificationEmail(String toEmail, String firstName, String rawToken) {
        sendOrLogUnconfigured("VERIFY_EMAIL", toEmail, "Verify your HEROINE-EV account",
                siteUrl + "/account/verify-email?token=" + rawToken);
    }

    @Override
    public void sendPasswordResetEmail(String toEmail, String firstName, String rawToken) {
        sendOrLogUnconfigured("PASSWORD_RESET", toEmail, "Reset your HEROINE-EV password",
                siteUrl + "/account/reset-password?token=" + rawToken);
    }

    private void sendOrLogUnconfigured(String type, String toEmail, String subject, String actionUrl) {
        if (!isConfigured()) {
            log.warn("Transactional email disabled (SMTP unconfigured): type={}", type);
            notificationEventService.queue(type, "EMAIL", toEmail, "AUTH_EMAIL", type,
                    "{\"delivery\":\"NOT_CONFIGURED\"}");
            return;
        }
        JavaMailSender sender = mailSenderProvider.getIfAvailable();
        if (sender == null) {
            log.warn("Transactional email disabled (JavaMailSender unavailable): type={}", type);
            notificationEventService.queue(type, "EMAIL", toEmail, "AUTH_EMAIL", type,
                    "{\"delivery\":\"SENDER_UNAVAILABLE\"}");
            return;
        }
        try {
            MimeMessage msg = sender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(msg, false, "UTF-8");
            helper.setFrom(fromAddress);
            helper.setTo(toEmail);
            helper.setSubject(subject);
            helper.setText("Please use the following link: " + actionUrl, false);
            sender.send(msg);
            log.info("Transactional email dispatched: type={}", type);
        } catch (Exception ex) {
            log.error("Transactional email dispatch failed: type={} error={}", type, ex.getClass().getSimpleName());
            notificationEventService.queue(type, "EMAIL", toEmail, "AUTH_EMAIL", type,
                    "{\"delivery\":\"DISPATCH_FAILED\",\"error\":\"" + ex.getClass().getSimpleName() + "\"}");
        }
    }
}
