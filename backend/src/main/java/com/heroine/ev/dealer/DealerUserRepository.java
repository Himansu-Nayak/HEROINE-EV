package com.heroine.ev.dealer;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.UUID;

public interface DealerUserRepository extends JpaRepository<DealerUser, UUID> {

    @Query("SELECT du.dealerId FROM DealerUser du WHERE du.userId = :userId AND du.active = true")
    List<UUID> findActiveDealerIdsByUserId(@Param("userId") UUID userId);
}
