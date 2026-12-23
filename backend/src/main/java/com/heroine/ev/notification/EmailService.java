package com.heroine.ev.notification;

public interface EmailService {
    void sendVerificationEmail(String toEmail, String firstName, String rawToken);
    void sendPasswordResetEmail(String toEmail, String firstName, String rawToken);
    void sendLoginOtpEmail(String toEmail, String firstName, String otpCode);
    default void sendInvitationEmail(String toEmail, String firstName, String rawToken, String roleName) {}
}
