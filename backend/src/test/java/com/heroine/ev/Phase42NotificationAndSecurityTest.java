package com.heroine.ev;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.heroine.ev.common.exception.ResourceNotFoundException;
import com.heroine.ev.common.exception.UnauthorizedException;
import com.heroine.ev.dealer.DealerService;
import com.heroine.ev.notification.NotificationDeliveryResult;
import com.heroine.ev.notification.NotificationEvent;
import com.heroine.ev.notification.NotificationEventRepository;
import com.heroine.ev.notification.NotificationEventService;
import com.heroine.ev.notification.NotificationTemplateService;
import com.heroine.ev.notification.NotificationWebhookController;
import com.heroine.ev.notification.NotificationWorker;
import com.heroine.ev.notification.ProdEmailService;
import com.heroine.ev.notification.providers.EmailNotificationProvider;
import com.heroine.ev.notification.providers.SmsNotificationProvider;
import com.heroine.ev.notification.providers.WhatsAppNotificationProvider;
import com.sun.net.httpserver.HttpServer;
import jakarta.mail.Session;
import jakarta.mail.internet.MimeMessage;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.mail.MailSendException;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.test.context.ActiveProfiles;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.util.HexFormat;
import java.util.Properties;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@SpringBootTest
@ActiveProfiles("test")
class Phase42NotificationAndSecurityTest {

    @Autowired private NotificationEventService notificationEventService;
    @Autowired private NotificationEventRepository notificationEventRepository;
    @Autowired private NotificationWorker notificationWorker;
    @Autowired private NotificationTemplateService templateService;
    @Autowired private DealerService dealerService;

    @SuppressWarnings("unchecked")
    private static ObjectProvider<JavaMailSender> providerFor(JavaMailSender sender) {
        ObjectProvider<JavaMailSender> provider = mock(ObjectProvider.class);
        when(provider.getIfAvailable()).thenReturn(sender);
        return provider;
    }

    private static NotificationEvent sampleEvent(String channel, String recipient) {
        NotificationEvent e = new NotificationEvent();
        e.setEventType("WELCOME_EMAIL");
        e.setChannel(channel);
        e.setRecipient(recipient);
        e.setEntityType("USER");
        e.setEntityId("u-1");
        e.setPayloadJson("{}");
        return e;
    }

    private static String hmacSha256(String body, String secret) throws Exception {
        Mac mac = Mac.getInstance("HmacSHA256");
        mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
        return HexFormat.of().formatHex(mac.doFinal(body.getBytes(StandardCharsets.UTF_8)));
    }

    @Test
    void emailNotificationProviderHandlesConfiguredSuccessRetryAndUnconfigured() {
        NotificationTemplateService.RenderedTemplate tpl =
                templateService.render(sampleEvent("EMAIL", "p42@heroine-ev.local"));

        EmailNotificationProvider unconfigured =
                new EmailNotificationProvider(providerFor(null), "", "");
        assertFalse(unconfigured.isConfigured());
        assertEquals("NOT_CONFIGURED", unconfigured.send(sampleEvent("EMAIL", "p42@heroine-ev.local"), tpl).outcome().name());

        JavaMailSender okSender = mock(JavaMailSender.class);
        when(okSender.createMimeMessage()).thenReturn(new MimeMessage(Session.getInstance(new Properties())));
        EmailNotificationProvider okProvider =
                new EmailNotificationProvider(providerFor(okSender), "127.0.0.1", "noreply@heroineev.com");
        assertTrue(okProvider.isConfigured());
        NotificationDeliveryResult okRes = okProvider.send(sampleEvent("EMAIL", "p42@heroine-ev.local"), tpl);
        assertEquals("DELIVERED", okRes.outcome().name());
        verify(okSender, times(1)).send(any(MimeMessage.class));

        JavaMailSender failSender = mock(JavaMailSender.class);
        when(failSender.createMimeMessage()).thenReturn(new MimeMessage(Session.getInstance(new Properties())));
        doThrow(new MailSendException("SMTP timeout")).when(failSender).send(any(MimeMessage.class));
        EmailNotificationProvider failProvider =
                new EmailNotificationProvider(providerFor(failSender), "127.0.0.1", "noreply@heroineev.com");
        assertEquals("FAILED_RETRYABLE", failProvider.send(sampleEvent("EMAIL", "p42@heroine-ev.local"), tpl).outcome().name());
    }

    @Test
    void prodEmailServiceHandlesSuccessFailureAndUnconfigured() {
        ProdEmailService unconfigured = new ProdEmailService(
                providerFor(null), notificationEventService, "", "", "http://localhost:3000");
        assertFalse(unconfigured.isConfigured());
        unconfigured.sendVerificationEmail("unconf@heroine-ev.local", "Rider", "tok1");

        JavaMailSender okSender = mock(JavaMailSender.class);
        when(okSender.createMimeMessage()).thenReturn(new MimeMessage(Session.getInstance(new Properties())));
        ProdEmailService okService = new ProdEmailService(
                providerFor(okSender), notificationEventService, "127.0.0.1", "noreply@heroineev.com", "http://localhost:3000");
        assertTrue(okService.isConfigured());
        okService.sendVerificationEmail("ok@heroine-ev.local", "Rider", "tok2");
        okService.sendPasswordResetEmail("ok@heroine-ev.local", "Rider", "tok3");
        verify(okSender, times(2)).send(any(MimeMessage.class));

        JavaMailSender failSender = mock(JavaMailSender.class);
        when(failSender.createMimeMessage()).thenReturn(new MimeMessage(Session.getInstance(new Properties())));
        doThrow(new MailSendException("SMTP down")).when(failSender).send(any(MimeMessage.class));
        ProdEmailService failService = new ProdEmailService(
                providerFor(failSender), notificationEventService, "127.0.0.1", "noreply@heroineev.com", "http://localhost:3000");
        failService.sendPasswordResetEmail("fail@heroine-ev.local", "Rider", "tok4");
    }

    @Test
    void smsAndWhatsAppProvidersHandleUnconfiguredInvalidPhoneAndHttpResponses() throws Exception {
        ObjectMapper om = new ObjectMapper();
        NotificationTemplateService.RenderedTemplate tpl =
                templateService.render(sampleEvent("SMS", "9876543210"));

        SmsNotificationProvider smsUnconf = new SmsNotificationProvider(om, "", "", "HRNEV");
        assertFalse(smsUnconf.isConfigured());
        assertEquals("NOT_CONFIGURED", smsUnconf.send(sampleEvent("SMS", "9876543210"), tpl).outcome().name());

        WhatsAppNotificationProvider waUnconf = new WhatsAppNotificationProvider(om, "", "", "http://127.0.0.1:1");
        assertFalse(waUnconf.isConfigured());
        assertEquals("NOT_CONFIGURED", waUnconf.send(sampleEvent("WHATSAPP", "9876543210"), tpl).outcome().name());

        final int[] statusToReturn = {200};
        HttpServer server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        server.createContext("/", ex -> {
            byte[] resp = "{\"id\":\"msg-42\"}".getBytes(StandardCharsets.UTF_8);
            ex.sendResponseHeaders(statusToReturn[0], resp.length);
            ex.getResponseBody().write(resp);
            ex.close();
        });
        server.start();
        try {
            String baseUrl = "http://127.0.0.1:" + server.getAddress().getPort();
            SmsNotificationProvider sms = new SmsNotificationProvider(om, baseUrl + "/sms", "test-key", "HRNEV");
            assertEquals("FAILED_PERMANENT", sms.send(sampleEvent("SMS", "abc"), tpl).outcome().name());
            statusToReturn[0] = 200;
            assertEquals("DELIVERED", sms.send(sampleEvent("SMS", "+919876543210"), tpl).outcome().name());
            statusToReturn[0] = 500;
            assertEquals("FAILED_RETRYABLE", sms.send(sampleEvent("SMS", "9876543210"), tpl).outcome().name());

            WhatsAppNotificationProvider wa = new WhatsAppNotificationProvider(om, "test-tok", "12345", baseUrl);
            assertEquals("FAILED_PERMANENT", wa.send(sampleEvent("WHATSAPP", "12"), tpl).outcome().name());
            statusToReturn[0] = 200;
            assertEquals("DELIVERED", wa.send(sampleEvent("WHATSAPP", "9876543210"), tpl).outcome().name());
            statusToReturn[0] = 400;
            assertEquals("FAILED_PERMANENT", wa.send(sampleEvent("WHATSAPP", "9876543210"), tpl).outcome().name());
        } finally {
            server.stop(0);
        }
    }

    @Test
    void notificationWorkerAndWebhookControllerAndDealerServiceWorkDeterministically() throws Exception {
        notificationEventService.queue("WELCOME_EMAIL", "EMAIL", "worker42@heroine-ev.local", "USER", "w42", "{}");
        int claimed = notificationWorker.processBatch(25);
        assertTrue(claimed >= 1);

        String secret = "p42-webhook-secret";
        NotificationWebhookController webhook = new NotificationWebhookController(notificationEventRepository, secret);
        assertThrows(UnauthorizedException.class, () -> webhook.handleCallback("resend", "bad-sig", "{}"));

        String badJson = "{not-json";
        assertEquals("ignored", webhook.handleCallback("resend", hmacSha256(badJson, secret), badJson).data().get("status"));

        String blankId = "{\"providerMessageId\":\"\",\"status\":\"DELIVERED\"}";
        assertEquals("ignored", webhook.handleCallback("resend", hmacSha256(blankId, secret), blankId).data().get("status"));

        assertTrue(dealerService.listDealers(null).stream().noneMatch(d ->
                "Bengaluru".equalsIgnoreCase(d.city()) || "Delhi".equalsIgnoreCase(d.city()) || "Mumbai".equalsIgnoreCase(d.city())));
        assertTrue(dealerService.listDealers("Bengaluru").isEmpty());
        assertThrows(ResourceNotFoundException.class, () -> dealerService.getBySlug("indiranagar"));
        assertThrows(ResourceNotFoundException.class, () -> dealerService.getBySlug("non-existent-dealer"));
    }
}
