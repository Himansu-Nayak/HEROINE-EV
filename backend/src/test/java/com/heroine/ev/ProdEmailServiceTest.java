package com.heroine.ev;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.heroine.ev.notification.NotificationEventService;
import com.heroine.ev.notification.ProdEmailService;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.mail.javamail.JavaMailSender;

import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

class ProdEmailServiceTest {

    @SuppressWarnings("unchecked")
    @Test
    void sendsBrandedLoginOtpEmailViaResendWhenConfigured() throws Exception {
        ObjectProvider<JavaMailSender> mailProvider = mock(ObjectProvider.class);
        NotificationEventService notifService = mock(NotificationEventService.class);
        HttpClient httpClient = mock(HttpClient.class);
        HttpResponse<String> response = mock(HttpResponse.class);
        when(response.statusCode()).thenReturn(200);
        when(httpClient.send(any(HttpRequest.class), any(HttpResponse.BodyHandler.class))).thenReturn(response);

        ProdEmailService service = new ProdEmailService(
                mailProvider,
                notifService,
                new ObjectMapper(),
                httpClient,
                "",
                "",
                "re_test_key_1234567890abcdef",
                "no-reply@heroineev.com",
                "https://heroineev.com"
        );

        assertTrue(service.isResendConfigured());
        assertTrue(service.isConfigured());

        service.sendLoginOtpEmail("rider@example.com", "Asha", "654321");

        ArgumentCaptor<HttpRequest> reqCaptor = ArgumentCaptor.forClass(HttpRequest.class);
        verify(httpClient, times(1)).send(reqCaptor.capture(), any(HttpResponse.BodyHandler.class));
        assertEquals("https://api.resend.com/emails", reqCaptor.getValue().uri().toString());
        assertEquals("Bearer re_test_key_1234567890abcdef",
                reqCaptor.getValue().headers().firstValue("Authorization").orElse(""));
        verifyNoInteractions(notifService);
    }

    @SuppressWarnings("unchecked")
    @Test
    void queuesNonRetryableFailureWhenResendReturnsHttpError() throws Exception {
        ObjectProvider<JavaMailSender> mailProvider = mock(ObjectProvider.class);
        NotificationEventService notifService = mock(NotificationEventService.class);
        HttpClient httpClient = mock(HttpClient.class);
        HttpResponse<String> response = mock(HttpResponse.class);
        when(response.statusCode()).thenReturn(422);
        when(httpClient.send(any(HttpRequest.class), any(HttpResponse.BodyHandler.class))).thenReturn(response);

        ProdEmailService service = new ProdEmailService(
                mailProvider,
                notifService,
                new ObjectMapper(),
                httpClient,
                "",
                "",
                "re_test_key_1234567890abcdef",
                "no-reply@heroineev.com",
                "https://heroineev.com"
        );

        service.sendLoginOtpEmail("rider@example.com", "Asha", "654321");

        verify(notifService, times(1)).queueNonRetryableFailure(
                eq("LOGIN_OTP"),
                eq("EMAIL"),
                eq("rider@example.com"),
                eq("AUTH_EMAIL"),
                eq("LOGIN_OTP"),
                contains("RESEND_HTTP_422"),
                contains("422")
        );
    }
}
