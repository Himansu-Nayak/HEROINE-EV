package com.heroine.ev;

import com.heroine.ev.notification.NotificationEventService;
import com.heroine.ev.notification.ProdEmailService;
import jakarta.mail.Session;
import jakarta.mail.internet.MimeMessage;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.mail.MailSendException;
import org.springframework.mail.javamail.JavaMailSender;

import java.util.Properties;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.contains;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class Phase53OtpEmailServiceTest {

    @SuppressWarnings("unchecked")
    private ObjectProvider<JavaMailSender> providerOf(JavaMailSender sender) {
        ObjectProvider<JavaMailSender> provider = mock(ObjectProvider.class);
        when(provider.getIfAvailable()).thenReturn(sender);
        return provider;
    }

    @Test
    void sendsActualOtpWhenSmtpConfigured() throws Exception {
        JavaMailSender sender = mock(JavaMailSender.class);
        MimeMessage mime = new MimeMessage(Session.getInstance(new Properties()));
        when(sender.createMimeMessage()).thenReturn(mime);
        NotificationEventService events = mock(NotificationEventService.class);

        ProdEmailService service = new ProdEmailService(
                providerOf(sender), events, "smtp.example.com", "no-reply@heroineev.com", "https://heroineev.com"
        );
        service.sendLoginOtpEmail("rider@example.com", "Ananya", "739204");

        verify(sender).send(mime);
        String body = String.valueOf(mime.getContent());
        assertTrue(body.contains("739204"));
        assertTrue(body.contains("Ananya"));
    }

    @Test
    void handlesUnconfiguredAndFailedDeliveryWithoutLeakingOtpInOutbox() {
        NotificationEventService events = mock(NotificationEventService.class);
        ProdEmailService unconfigured = new ProdEmailService(
                providerOf(null), events, "", "", "https://heroineev.com"
        );
        unconfigured.sendLoginOtpEmail("rider@example.com", "Ananya", "654321");

        ArgumentCaptor<String> payloadCap = ArgumentCaptor.forClass(String.class);
        verify(events).queueNonRetryableFailure(eq("LOGIN_OTP"), eq("EMAIL"), eq("rider@example.com"),
                eq("AUTH_EMAIL"), eq("LOGIN_OTP"), payloadCap.capture(), anyString());
        assertTrue(payloadCap.getValue().contains("NOT_CONFIGURED"));
        assertFalse(payloadCap.getValue().contains("654321"));

        JavaMailSender failingSender = mock(JavaMailSender.class);
        MimeMessage mime = new MimeMessage(Session.getInstance(new Properties()));
        when(failingSender.createMimeMessage()).thenReturn(mime);
        doThrow(new MailSendException("SMTP rejected")).when(failingSender).send(mime);
        NotificationEventService events2 = mock(NotificationEventService.class);

        ProdEmailService failingService = new ProdEmailService(
                providerOf(failingSender), events2, "smtp.example.com", "no-reply@heroineev.com", "https://heroineev.com"
        );
        failingService.sendLoginOtpEmail("rider@example.com", "Ananya", "918273");

        verify(events2).queueNonRetryableFailure(eq("LOGIN_OTP"), eq("EMAIL"), eq("rider@example.com"),
                eq("AUTH_EMAIL"), eq("LOGIN_OTP"), contains("DISPATCH_FAILED"), anyString());
        ArgumentCaptor<String> failPayload = ArgumentCaptor.forClass(String.class);
        verify(events2).queueNonRetryableFailure(anyString(), anyString(), anyString(), anyString(), anyString(), failPayload.capture(), anyString());
        assertFalse(failPayload.getValue().contains("918273"));
    }
}
