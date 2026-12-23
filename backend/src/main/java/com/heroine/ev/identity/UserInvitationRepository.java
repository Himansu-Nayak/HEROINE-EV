package com.heroine.ev.identity;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

public interface UserInvitationRepository extends JpaRepository<UserInvitation, UUID> {
    Optional<UserInvitation> findByTokenHash(String tokenHash);

    @Modifying
    @Query("UPDATE UserInvitation i SET i.acceptedAt = :now WHERE i.id = :id AND i.acceptedAt IS NULL AND i.expiresAt > :now")
    int markAcceptedIfValid(@Param("id") UUID id, @Param("now") Instant now);

    @Modifying
    @Query("UPDATE UserInvitation i SET i.acceptedAt = :now WHERE i.user.id = :userId AND i.acceptedAt IS NULL")
    int invalidatePendingByUserId(@Param("userId") UUID userId, @Param("now") Instant now);
}
