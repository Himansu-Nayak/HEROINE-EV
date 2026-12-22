package com.heroine.ev.common.audit;

import com.heroine.ev.common.config.RequestIdFilter;
import org.slf4j.MDC;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
public class AuditService {

    private final AuditLogRepository auditLogRepository;

    public AuditService(AuditLogRepository auditLogRepository) {
        this.auditLogRepository = auditLogRepository;
    }

    @Transactional(propagation = Propagation.REQUIRED)
    public void log(UUID actorId, String action, String entityType, String entityId, String summary) {
        AuditLog entry = new AuditLog();
        entry.setActorId(actorId);
        entry.setAction(action);
        entry.setEntityType(entityType);
        entry.setEntityId(entityId);
        entry.setRequestId(MDC.get(RequestIdFilter.MDC_KEY));
        entry.setSummary(summary != null && summary.length() > 500 ? summary.substring(0, 500) : summary);
        auditLogRepository.save(entry);
    }
}
