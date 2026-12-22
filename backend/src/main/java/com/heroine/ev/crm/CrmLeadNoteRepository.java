package com.heroine.ev.crm;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface CrmLeadNoteRepository extends JpaRepository<CrmLeadNote, UUID> {
    List<CrmLeadNote> findAllByLeadIdOrderByCreatedAtDesc(UUID leadId);
}
