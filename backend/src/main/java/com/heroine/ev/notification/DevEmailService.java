package com.heroine.ev.notification;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.List;
import java.util.concurrent.CopyOnWriteArrayList;

@Service
@Profile({"dev", "test"})
public class DevEmailService implements EmailService {

    private static final Logger log = LoggerFactory.getLogger(DevEmailService.class);

    public record DevOutboxMessage(String toEmail, String type, String token, Instant sentAt) {}

    private final List<DevOutboxMessage> outbox = new CopyOnWriteArrayList<>();

    @Override
    public void sendVerificationEmail(String toEmail, String firstName, String rawToken) {
        outbox.add(new DevOutboxMessage(toEmail, "VERIFY_EMAIL", rawToken, Instant.now()));
        log.info("Development email queued: type=VERIFY_EMAIL to={}", maskEmail(toEmail));
    }

    @Override
    public void sendPasswordResetEmail(String toEmail, String firstName, String rawToken) {
        outbox.add(new DevOutboxMessage(toEmail, "PASSWORD_RESET", rawToken, Instant.now()));
        log.info("Development email queued: type=PASSWORD_RESET to={}", maskEmail(toEmail));
    }

    @Override
    public void sendLoginOtpEmail(String toEmail, String firstName, String otpCode) {
        outbox.add(new DevOutboxMessage(toEmail, "LOGIN_OTP", otpCode, Instant.now()));
        log.info("Development email queued: type=LOGIN_OTP to={} (code redacted)", maskEmail(toEmail));
    }

    @Override
    public void sendInvitationEmail(String toEmail, String firstName, String rawToken, String roleName) {
        outbox.add(new DevOutboxMessage(toEmail, "USER_INVITATION", rawToken, Instant.now()));
        log.info("Development email queued: type=USER_INVITATION role={} to={} (token redacted)", roleName, maskEmail(toEmail));
    }

    public List<DevOutboxMessage> getOutbox() {
        return List.copyOf(outbox);
    }

    public void clearOutbox() {
        outbox.clear();
    }

    private String maskEmail(String email) {
        int at = email.indexOf('@');
        if (at <= 1) return "***";
        return email.charAt(0) + "***" + email.substring(at);
    }
}
