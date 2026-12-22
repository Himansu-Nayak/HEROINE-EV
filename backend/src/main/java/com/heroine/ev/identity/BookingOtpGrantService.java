package com.heroine.ev.identity;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.heroine.ev.common.exception.UnauthorizedException;
import com.heroine.ev.common.security.TokenHashUtil;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.Base64;
import java.util.Locale;
import java.util.UUID;

@Service
public class BookingOtpGrantService {

    private final JdbcTemplate jdbcTemplate;
    private final ObjectMapper objectMapper;
    private final String otpHashSecret;

    public BookingOtpGrantService(
            JdbcTemplate jdbcTemplate,
            ObjectMapper objectMapper,
            @Value("${app.otp.hash-secret:}") String otpHashSecret
    ) {
        this.jdbcTemplate = jdbcTemplate;
        this.objectMapper = objectMapper;
        this.otpHashSecret = otpHashSecret == null ? "" : otpHashSecret.trim();
    }

    /**
     * Verifies and atomically consumes a single-use, email- and purpose-bound
     * OTP verification grant inside the caller's database transaction.
     */
    @Transactional(propagation = Propagation.MANDATORY)
    public void verifyAndConsume(
            String verificationToken,
            String normalizedEmail,
            String expectedPurpose,
            String operation
    ) {
        if (otpHashSecret.length() < 32) {
            throw new UnauthorizedException("OTP verification service is not configured");
        }
        if (verificationToken == null || verificationToken.isBlank()) {
            throw new UnauthorizedException("Email OTP verification is required");
        }

        String[] parts = verificationToken.trim().split("\\.");
        if (parts.length != 2) {
            throw new UnauthorizedException("Malformed OTP verification grant");
        }
        String payloadB64 = parts[0];
        String sigB64 = parts[1];

        String expectedSig = hmacBase64Url(payloadB64, otpHashSecret);
        if (!MessageDigest.isEqual(
                sigB64.getBytes(StandardCharsets.UTF_8),
                expectedSig.getBytes(StandardCharsets.UTF_8))) {
            throw new UnauthorizedException("Invalid OTP verification grant signature");
        }

        UUID jti;
        String tokenEmail;
        String tokenPurpose;
        long expMs;
        try {
            byte[] decoded = Base64.getUrlDecoder().decode(payloadB64);
            JsonNode node = objectMapper.readTree(decoded);
            jti = UUID.fromString(node.path("jti").asText(""));
            tokenEmail = node.path("email").asText("").trim().toLowerCase(Locale.ROOT);
            tokenPurpose = node.path("purpose").asText("").trim().toUpperCase(Locale.ROOT);
            expMs = node.path("exp").asLong(0L);
        } catch (Exception ex) {
            throw new UnauthorizedException("Invalid OTP verification grant payload");
        }

        Instant now = Instant.now();
        if (expMs <= 0L || now.toEpochMilli() > expMs) {
            throw new UnauthorizedException("OTP verification grant has expired");
        }
        if (!tokenEmail.equals(normalizedEmail.trim().toLowerCase(Locale.ROOT))) {
            throw new UnauthorizedException("OTP verification grant does not match submitted email");
        }
        if (!tokenPurpose.equals(expectedPurpose.trim().toUpperCase(Locale.ROOT))) {
            throw new UnauthorizedException("OTP verification grant purpose mismatch");
        }

        String emailHash = TokenHashUtil.sha256Hex(tokenEmail);
        Timestamp nowTs = Timestamp.from(now);
        int updated = jdbcTemplate.update(
                "UPDATE otp_verification_grants " +
                "SET consumed_at = ?, consumed_by_operation = ? " +
                "WHERE jti = ? AND email_hash = ? AND purpose = ? " +
                "AND consumed_at IS NULL AND expires_at > ?",
                nowTs,
                operation,
                jti,
                emailHash,
                tokenPurpose,
                nowTs
        );
        if (updated != 1) {
            throw new UnauthorizedException("OTP verification grant is invalid, expired, or already used");
        }
    }

    /**
     * Test helper for minting and persisting a valid single-use grant in the
     * shared otp_verification_grants table.
     */
    public String issueGrantForTest(String email, String purpose, Instant expiresAt) {
        String normalized = email.trim().toLowerCase(Locale.ROOT);
        String normPurpose = purpose.trim().toUpperCase(Locale.ROOT);
        UUID jti = UUID.randomUUID();
        Instant now = Instant.now();
        String emailHash = TokenHashUtil.sha256Hex(normalized);

        jdbcTemplate.update(
                "INSERT INTO otp_verification_grants (jti, challenge_id, email_hash, purpose, issued_at, expires_at) " +
                "VALUES (?, ?, ?, ?, ?, ?)",
                jti,
                UUID.randomUUID(),
                emailHash,
                normPurpose,
                Timestamp.from(now),
                Timestamp.from(expiresAt)
        );

        String json = "{\"jti\":\"" + jti + "\",\"email\":\"" + normalized + "\",\"purpose\":\"" + normPurpose +
                "\",\"iat\":" + now.toEpochMilli() + ",\"exp\":" + expiresAt.toEpochMilli() + "}";
        String payloadB64 = Base64.getUrlEncoder().withoutPadding()
                .encodeToString(json.getBytes(StandardCharsets.UTF_8));
        String sigB64 = hmacBase64Url(payloadB64, otpHashSecret);
        return payloadB64 + "." + sigB64;
    }

    private static String hmacBase64Url(String payload, String secret) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            byte[] raw = mac.doFinal(payload.getBytes(StandardCharsets.UTF_8));
            return Base64.getUrlEncoder().withoutPadding().encodeToString(raw);
        } catch (Exception ex) {
            throw new IllegalStateException("Unable to compute HMAC-SHA256", ex);
        }
    }
}
