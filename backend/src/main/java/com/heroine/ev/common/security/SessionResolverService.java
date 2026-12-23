package com.heroine.ev.common.security;

import com.heroine.ev.identity.AuthSession;
import com.heroine.ev.identity.AuthSessionRepository;
import com.heroine.ev.identity.Permission;
import com.heroine.ev.identity.Role;
import com.heroine.ev.identity.User;
import com.heroine.ev.identity.UserRepository;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.HashSet;
import java.util.Optional;
import java.util.Set;

@Service
public class SessionResolverService {

    private final AuthSessionRepository sessionRepository;
    private final UserRepository userRepository;

    public SessionResolverService(AuthSessionRepository sessionRepository, UserRepository userRepository) {
        this.sessionRepository = sessionRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public Optional<UsernamePasswordAuthenticationToken> resolve(String rawToken) {
        if (rawToken == null || rawToken.isBlank()) return Optional.empty();

        String tokenHash = TokenHashUtil.sha256Hex(rawToken);
        Optional<AuthSession> optSession = sessionRepository.findByTokenHash(tokenHash);
        if (optSession.isEmpty()) return Optional.empty();

        AuthSession session = optSession.get();
        Instant now = Instant.now();
        if (session.getRevokedAt() != null || !session.getExpiresAt().isAfter(now)) {
            return Optional.empty();
        }

        Optional<User> optUser = userRepository.findWithRolesById(session.getUser().getId());
        if (optUser.isEmpty() || !"ACTIVE".equals(optUser.get().getStatus())) {
            return Optional.empty();
        }

        User user = optUser.get();
        if (sessionRepository.touchLastUsedIfActive(session.getId(), now) != 1) {
            return Optional.empty();
        }

        Set<String> roleCodes = new HashSet<>();
        Set<String> permCodes = new HashSet<>();
        Set<GrantedAuthority> authorities = new HashSet<>();

        for (Role role : user.getRoles()) {
            roleCodes.add(role.getCode());
            authorities.add(new SimpleGrantedAuthority("ROLE_" + role.getCode()));
            for (Permission perm : role.getPermissions()) {
                permCodes.add(perm.getCode());
                authorities.add(new SimpleGrantedAuthority(perm.getCode()));
            }
        }

        HeroinePrincipal principal = new HeroinePrincipal(
                user.getId(),
                session.getId(),
                user.getEmail(),
                roleCodes,
                permCodes,
                user.isDemo()
        );
        return Optional.of(new UsernamePasswordAuthenticationToken(principal, null, authorities));
    }
}
