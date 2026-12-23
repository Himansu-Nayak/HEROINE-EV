package com.heroine.ev.notification;

import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.mail.internet.MimeMessage;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Profile;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;
import org.springframework.web.util.HtmlUtils;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.List;
import java.util.Map;

@Service
@Profile("!dev & !test")
public class ProdEmailService implements EmailService {

    private static final Logger log = LoggerFactory.getLogger(ProdEmailService.class);
    private static final URI RESEND_EMAILS_URI = URI.create("https://api.resend.com/emails");

    private final ObjectProvider<JavaMailSender> mailSenderProvider;
    private final NotificationEventService notificationEventService;
    private final ObjectMapper objectMapper;
    private final HttpClient httpClient;
    private final String mailHost;
    private final String fromAddress;
    private final String resendApiKey;
    private final String resendFromAddress;
    private final String siteUrl;

    @Autowired
    public ProdEmailService(
            ObjectProvider<JavaMailSender> mailSenderProvider,
            NotificationEventService notificationEventService,
            ObjectMapper objectMapper,
            @Value("${spring.mail.host:}") String mailHost,
            @Value("${app.notifications.email.from:}") String fromAddress,
            @Value("${app.notifications.resend.api-key:}") String resendApiKey,
            @Value("${app.notifications.resend.from:}") String resendFromAddress,
            @Value("${app.site-url:https://heroineev.com}") String siteUrl
    ) {
        this(
                mailSenderProvider,
                notificationEventService,
                objectMapper,
                HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(10)).build(),
                mailHost,
                fromAddress,
                resendApiKey,
                resendFromAddress,
                siteUrl
        );
    }

    public ProdEmailService(
            ObjectProvider<JavaMailSender> mailSenderProvider,
            NotificationEventService notificationEventService,
            String mailHost,
            String fromAddress,
            String siteUrl
    ) {
        this(
                mailSenderProvider,
                notificationEventService,
                new ObjectMapper(),
                HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(10)).build(),
                mailHost,
                fromAddress,
                "",
                "",
                siteUrl
        );
    }

    public ProdEmailService(
            ObjectProvider<JavaMailSender> mailSenderProvider,
            NotificationEventService notificationEventService,
            ObjectMapper objectMapper,
            HttpClient httpClient,
            String mailHost,
            String fromAddress,
            String resendApiKey,
            String resendFromAddress,
            String siteUrl
    ) {
        this.mailSenderProvider = mailSenderProvider;
        this.notificationEventService = notificationEventService;
        this.objectMapper = objectMapper;
        this.httpClient = httpClient;
        this.mailHost = mailHost == null ? "" : mailHost.trim();
        this.fromAddress = fromAddress == null ? "" : fromAddress.trim();
        this.resendApiKey = resendApiKey == null ? "" : resendApiKey.trim();
        this.resendFromAddress = resendFromAddress == null ? "" : resendFromAddress.trim();
        this.siteUrl = siteUrl == null ? "https://heroineev.com" : siteUrl.trim();
    }

    public boolean isResendConfigured() {
        String effectiveFrom = resendFromAddress.isEmpty() ? fromAddress : resendFromAddress;
        return resendApiKey.startsWith("re_") && resendApiKey.length() >= 16 && !effectiveFrom.isEmpty();
    }

    public boolean isSmtpConfigured() {
        return !mailHost.isEmpty() && !fromAddress.isEmpty() && mailSenderProvider.getIfAvailable() != null;
    }

    public boolean isConfigured() {
        return isResendConfigured() || isSmtpConfigured();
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

    @Override
    public void sendLoginOtpEmail(String toEmail, String firstName, String otpCode) {
        String safeName = (firstName == null || firstName.isBlank()) ? "Rider" : firstName.trim();
        String textBody = "Hello " + safeName + ",\n\n"
                + "Your one-time HEROINE-EV sign-in code is: " + otpCode + "\n\n"
                + "This code expires in 10 minutes and can be used only once. "
                + "If you did not request this login code, ignore this email and do not share it with anyone.\n\n"
                + "HEROINE-EV | Odisha. Powered by Electric.";

        String escapedName = HtmlUtils.htmlEscape(safeName);
        String escapedCode = HtmlUtils.htmlEscape(otpCode);
        String htmlBody = "<!DOCTYPE html><html><body style=\"margin:0;padding:24px;background:#0e0e0e;color:#ffffff;font-family:Arial,sans-serif;\">"
                + "<div style=\"max-width:520px;margin:0 auto;background:#111111;border:1px solid #262626;border-radius:16px;padding:28px;\">"
                + "<div style=\"font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#16a66a;font-weight:700;\">HEROINE-EV // ODISHA. POWERED BY ELECTRIC.</div>"
                + "<h1 style=\"font-size:20px;margin:12px 0 8px;color:#ffffff;\">One-Time Sign-In Code</h1>"
                + "<p style=\"font-size:14px;line-height:1.6;color:#d4d4d8;\">Hello " + escapedName + ", use this single-use verification code to sign in to your HEROINE-EV account:</p>"
                + "<div style=\"margin:20px 0;padding:16px;text-align:center;background:#0e0e0e;border:1px solid #16a66a;border-radius:12px;font-family:monospace;font-size:30px;letter-spacing:8px;font-weight:700;color:#ffffff;\">"
                + escapedCode
                + "</div>"
                + "<p style=\"font-size:13px;line-height:1.5;color:#a1a1aa;\">This code expires in <strong>10 minutes</strong> and can be used only once.</p>"
                + "<p style=\"font-size:12px;line-height:1.5;color:#71717a;border-top:1px solid #262626;padding-top:14px;margin-top:20px;\">"
                + "Security notice: HEROINE-EV will never ask for this code over phone or chat. If you did not request a sign-in code, you can safely ignore this email."
                + "</p></div></body></html>";

        sendContentOrLogUnconfigured("LOGIN_OTP", toEmail, "Your HEROINE-EV sign-in code", textBody, htmlBody);
    }

    @Override
    public void sendInvitationEmail(String toEmail, String firstName, String rawToken, String roleName) {
        String safeName = (firstName == null || firstName.isBlank()) ? "Team Member" : firstName.trim();
        String safeRole = (roleName == null || roleName.isBlank()) ? "Member" : roleName.trim();
        String acceptUrl = siteUrl + "/account/accept-invitation?token=" + rawToken;
        String textBody = "Hello " + safeName + ",\n\n"
                + "You have been invited to HEROINE-EV with the role: " + safeRole + ".\n\n"
                + "Activate your account and set your password using this single-use link (expires in 48 hours):\n"
                + acceptUrl + "\n\n"
                + "If you did not expect this invitation, please ignore this email.\n\n"
                + "HEROINE-EV | Odisha. Powered by Electric.";

        String escapedName = HtmlUtils.htmlEscape(safeName);
        String escapedRole = HtmlUtils.htmlEscape(safeRole);
        String escapedUrl = HtmlUtils.htmlEscape(acceptUrl);
        String htmlBody = "<!DOCTYPE html><html><body style=\"margin:0;padding:24px;background:#0e0e0e;color:#ffffff;font-family:Arial,sans-serif;\">"
                + "<div style=\"max-width:520px;margin:0 auto;background:#111111;border:1px solid #262626;border-radius:16px;padding:28px;\">"
                + "<div style=\"font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#16a66a;font-weight:700;\">HEROINE-EV // ACCOUNT INVITATION</div>"
                + "<h1 style=\"font-size:20px;margin:12px 0 8px;color:#ffffff;\">Activate Your HEROINE-EV Account</h1>"
                + "<p style=\"font-size:14px;line-height:1.6;color:#d4d4d8;\">Hello " + escapedName + ", an administrator invited you to HEROINE-EV as <strong>" + escapedRole + "</strong>.</p>"
                + "<p style=\"margin:22px 0;\"><a href=\"" + escapedUrl + "\" style=\"display:inline-block;padding:12px 24px;background:#16a66a;color:#0e0e0e;text-decoration:none;border-radius:999px;font-weight:700;font-size:13px;\">Set Password &amp; Activate Account</a></p>"
                + "<p style=\"font-size:12px;line-height:1.5;color:#71717a;\">This single-use invitation link expires in 48 hours. Never share this link with anyone.</p>"
                + "</div></body></html>";

        sendContentOrLogUnconfigured("USER_INVITATION", toEmail, "You are invited to HEROINE-EV", textBody, htmlBody);
    }

    private void sendOrLogUnconfigured(String type, String toEmail, String subject, String actionUrl) {
        sendContentOrLogUnconfigured(type, toEmail, subject, "Please use the following link: " + actionUrl, null);
    }

    private void sendContentOrLogUnconfigured(String type, String toEmail, String subject, String bodyText, String htmlBody) {
        if (!isConfigured()) {
            log.warn("Transactional email disabled (Resend and SMTP unconfigured): type={}", type);
            notificationEventService.queueNonRetryableFailure(type, "EMAIL", toEmail, "AUTH_EMAIL", type,
                    "{\"delivery\":\"NOT_CONFIGURED\"}", "Email provider unconfigured");
            return;
        }
        if (isResendConfigured()) {
            sendViaResend(type, toEmail, subject, bodyText, htmlBody);
            return;
        }
        JavaMailSender sender = mailSenderProvider.getIfAvailable();
        if (sender == null) {
            log.warn("Transactional email disabled (JavaMailSender unavailable): type={}", type);
            notificationEventService.queueNonRetryableFailure(type, "EMAIL", toEmail, "AUTH_EMAIL", type,
                    "{\"delivery\":\"SENDER_UNAVAILABLE\"}", "JavaMailSender unavailable");
            return;
        }
        try {
            MimeMessage msg = sender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(msg, false, "UTF-8");
            helper.setFrom(fromAddress);
            helper.setTo(toEmail);
            helper.setSubject(subject);
            helper.setText(bodyText, false);
            sender.send(msg);
            log.info("Transactional email dispatched via SMTP: type={}", type);
        } catch (Exception ex) {
            log.error("Transactional email SMTP dispatch failed: type={} error={}", type, ex.getClass().getSimpleName());
            notificationEventService.queueNonRetryableFailure(type, "EMAIL", toEmail, "AUTH_EMAIL", type,
                    "{\"delivery\":\"DISPATCH_FAILED\",\"error\":\"" + ex.getClass().getSimpleName() + "\"}",
                    "Dispatch failed: " + ex.getClass().getSimpleName());
        }
    }

    private void sendViaResend(String type, String toEmail, String subject, String bodyText, String htmlBody) {
        try {
            String effectiveFrom = resendFromAddress.isEmpty() ? fromAddress : resendFromAddress;
            Map<String, Object> payload = htmlBody != null
                    ? Map.of("from", effectiveFrom, "to", List.of(toEmail), "subject", subject, "text", bodyText, "html", htmlBody)
                    : Map.of("from", effectiveFrom, "to", List.of(toEmail), "subject", subject, "text", bodyText);
            String json = objectMapper.writeValueAsString(payload);
            HttpRequest req = HttpRequest.newBuilder(RESEND_EMAILS_URI)
                    .timeout(Duration.ofSeconds(15))
                    .header("Authorization", "Bearer " + resendApiKey)
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(json))
                    .build();
            HttpResponse<String> resp = httpClient.send(req, HttpResponse.BodyHandlers.ofString());
            if (resp.statusCode() < 200 || resp.statusCode() >= 300) {
                log.error("Transactional email Resend dispatch failed: type={} status={}", type, resp.statusCode());
                notificationEventService.queueNonRetryableFailure(type, "EMAIL", toEmail, "AUTH_EMAIL", type,
                        "{\"delivery\":\"RESEND_HTTP_" + resp.statusCode() + "\"}",
                        "Resend returned HTTP " + resp.statusCode());
                return;
            }
            log.info("Transactional email dispatched via Resend: type={}", type);
        } catch (Exception ex) {
            log.error("Transactional email Resend dispatch failed: type={} error={}", type, ex.getClass().getSimpleName());
            notificationEventService.queueNonRetryableFailure(type, "EMAIL", toEmail, "AUTH_EMAIL", type,
                    "{\"delivery\":\"DISPATCH_FAILED\",\"error\":\"" + ex.getClass().getSimpleName() + "\"}",
                    "Dispatch failed: " + ex.getClass().getSimpleName());
        }
    }
}
