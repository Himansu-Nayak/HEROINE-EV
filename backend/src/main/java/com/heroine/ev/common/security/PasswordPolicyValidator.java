package com.heroine.ev.common.security;

import com.heroine.ev.common.exception.BadRequestException;
import org.springframework.stereotype.Component;

import java.nio.charset.StandardCharsets;
import java.util.Set;

@Component
public class PasswordPolicyValidator {

    private static final Set<String> COMMON_PASSWORDS = Set.of(
            "password", "password123", "12345678", "123456789", "qwerty123",
            "letmein1", "admin123", "welcome1", "heroine123", "iloveyou1"
    );

    public void validate(String password) {
        if (password == null || password.isBlank()) {
            throw new BadRequestException("Password is required");
        }
        int byteLen = password.getBytes(StandardCharsets.UTF_8).length;
        if (password.length() < 8) {
            throw new BadRequestException("Password must be at least 8 characters");
        }
        if (byteLen > 72) {
            throw new BadRequestException("Password must not exceed 72 bytes");
        }
        if (COMMON_PASSWORDS.contains(password.toLowerCase())) {
            throw new BadRequestException("Choose a less common password");
        }
    }
}
