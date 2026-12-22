package com.heroine.ev.identity;

import com.heroine.ev.common.exception.BadRequestException;
import com.heroine.ev.common.security.PasswordPolicyValidator;
import com.heroine.ev.common.security.TokenHashUtil;
import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class PasswordPolicyAndTokenUnitTest {

    private final PasswordPolicyValidator validator = new PasswordPolicyValidator();

    @Test
    void rejectsWeakShortAndOversizedPasswords() {
        assertThrows(BadRequestException.class, () -> validator.validate("short"));
        assertThrows(BadRequestException.class, () -> validator.validate("Password123"));
        assertThrows(BadRequestException.class, () -> validator.validate("a".repeat(73)));
        validator.validate("Kinetix#Pulse2026");
    }

    @Test
    void bcryptAndSha256TokenHashingWorkDeterministically() {
        BCryptPasswordEncoder encoder = new BCryptPasswordEncoder(10);
        String hash = encoder.encode("Kinetix#Pulse2026");
        assertTrue(encoder.matches("Kinetix#Pulse2026", hash));

        String raw = TokenHashUtil.generateSecureToken();
        assertNotEquals(raw, TokenHashUtil.sha256Hex(raw));
        assertEquals(64, TokenHashUtil.sha256Hex(raw).length());
    }
}
