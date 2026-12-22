package com.heroine.ev.crm;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;
import java.util.UUID;

public interface CrmLeadRepository extends JpaRepository<CrmLead, UUID> {
    List<CrmLead> findAllByOrderByCreatedAtDesc();
    List<CrmLead> findAllByStatusOrderByCreatedAtDesc(String status);
    List<CrmLead> findAllByDealerIdInOrderByCreatedAtDesc(Collection<UUID> dealerIds);
    List<CrmLead> findAllByStatusAndDealerIdInOrderByCreatedAtDesc(String status, Collection<UUID> dealerIds);
    long countByStatus(String status);

    @Query("SELECT l FROM CrmLead l WHERE " +
           "(:status IS NULL OR l.status = :status) AND " +
           "(:q IS NULL OR LOWER(l.fullName) LIKE :q OR LOWER(l.email) LIKE :q OR LOWER(l.topic) LIKE :q OR LOWER(l.city) LIKE :q)")
    Page<CrmLead> searchAdmin(@Param("status") String status, @Param("q") String q, Pageable pageable);

    @Query("SELECT l FROM CrmLead l WHERE " +
           "l.dealerId IN :dealerIds AND " +
           "(:status IS NULL OR l.status = :status) AND " +
           "(:q IS NULL OR LOWER(l.fullName) LIKE :q OR LOWER(l.email) LIKE :q OR LOWER(l.topic) LIKE :q OR LOWER(l.city) LIKE :q)")
    Page<CrmLead> searchAdminForDealers(
            @Param("status") String status,
            @Param("q") String q,
            @Param("dealerIds") Collection<UUID> dealerIds,
            Pageable pageable
    );
}
