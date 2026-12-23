package com.heroine.ev.crm;

import com.heroine.ev.common.audit.AuditService;
import com.heroine.ev.common.exception.BadRequestException;
import com.heroine.ev.common.exception.ResourceNotFoundException;
import com.heroine.ev.common.response.PageResponse;
import com.heroine.ev.common.security.HeroinePrincipal;
import com.heroine.ev.common.security.RateLimiterService;
import com.heroine.ev.dealer.DealerUserRepository;
import com.heroine.ev.identity.User;
import com.heroine.ev.identity.UserRepository;
import com.heroine.ev.notification.NotificationEventService;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.Set;
import java.util.UUID;

@Service
public class CrmService {

    private static final Set<String> ALLOWED_STATUSES = Set.of(
            "NEW", "CONTACTED", "QUALIFIED", "FOLLOW_UP", "CONVERTED", "LOST", "CLOSED"
    );
    private static final Set<String> ALLOWED_NOTE_TYPES = Set.of(
            "NOTE", "CALL", "EMAIL", "STATUS_CHANGE", "ASSIGNMENT"
    );

    private final CrmLeadRepository leadRepository;
    private final CrmLeadNoteRepository noteRepository;
    private final UserRepository userRepository;
    private final DealerUserRepository dealerUserRepository;
    private final NotificationEventService notificationService;
    private final RateLimiterService rateLimiter;
    private final AuditService auditService;

    public CrmService(
            CrmLeadRepository leadRepository,
            CrmLeadNoteRepository noteRepository,
            UserRepository userRepository,
            DealerUserRepository dealerUserRepository,
            NotificationEventService notificationService,
            RateLimiterService rateLimiter,
            AuditService auditService
    ) {
        this.leadRepository = leadRepository;
        this.noteRepository = noteRepository;
        this.userRepository = userRepository;
        this.dealerUserRepository = dealerUserRepository;
        this.notificationService = notificationService;
        this.rateLimiter = rateLimiter;
        this.auditService = auditService;
    }

    @Transactional
    public CrmDtos.InquiryReceipt submitInquiry(
            CrmDtos.CreateInquiryRequest req,
            HeroinePrincipal principal,
            String clientIp
    ) {
        if (principal != null && principal.demo()) {
            throw new AccessDeniedException("Demo identities cannot submit production CRM inquiries");
        }
        rateLimiter.checkLimit("inquiry:" + clientIp, 10, 60);

        CrmLead lead = new CrmLead();
        lead.setUserId(principal != null ? principal.userId() : null);
        lead.setSource("WEB_INQUIRY");
        lead.setTopic(req.topic().trim());
        lead.setFullName(req.fullName().trim());
        lead.setEmail(req.email().trim().toLowerCase());
        lead.setPhone(req.phone() != null && !req.phone().isBlank() ? req.phone().trim() : null);
        lead.setCity(req.city() != null && !req.city().isBlank() ? req.city().trim() : null);
        lead.setMessage(req.message().trim());
        lead.setStatus("NEW");
        lead.setLastActivityAt(Instant.now());
        lead = leadRepository.save(lead);

        notificationService.queue(
                "INQUIRY_RECEIVED",
                "EMAIL",
                lead.getEmail(),
                "CRM_LEAD",
                lead.getId().toString(),
                "{\"topic\":\"" + lead.getTopic().replace("\"", "'") + "\"}"
        );
        auditService.log(principal != null ? principal.userId() : null, "INQUIRY_SUBMITTED",
                "CRM_LEAD", lead.getId().toString(), "Customer inquiry recorded");

        return new CrmDtos.InquiryReceipt(lead.getId(), lead.getStatus(), lead.getCreatedAt());
    }

    private List<UUID> resolveScopedDealerIds(HeroinePrincipal principal) {
        if (principal == null) {
            throw new AccessDeniedException("Authentication required");
        }
        if (principal.demo()) {
            throw new AccessDeniedException("Demo identities cannot access production CRM");
        }
        if (principal.roles() != null && principal.roles().contains("ADMIN")) {
            return null;
        }
        return dealerUserRepository.findActiveDealerIdsByUserId(principal.userId());
    }

    private void assertLeadAccessible(CrmLead lead, HeroinePrincipal principal) {
        List<UUID> scopedDealerIds = resolveScopedDealerIds(principal);
        if (scopedDealerIds == null) {
            return;
        }
        if (lead.getDealerId() == null || !scopedDealerIds.contains(lead.getDealerId())) {
            throw new AccessDeniedException("Lead is outside your dealer scope");
        }
    }

    @Transactional(readOnly = true)
    public List<CrmDtos.LeadAdminView> listLeads(String status, HeroinePrincipal principal) {
        List<UUID> scopedDealerIds = resolveScopedDealerIds(principal);
        boolean hasStatus = status != null && !status.isBlank();
        List<CrmLead> rows;
        if (scopedDealerIds == null) {
            rows = hasStatus
                    ? leadRepository.findAllByStatusOrderByCreatedAtDesc(status.trim().toUpperCase())
                    : leadRepository.findAllByOrderByCreatedAtDesc();
        } else if (scopedDealerIds.isEmpty()) {
            rows = List.of();
        } else {
            rows = hasStatus
                    ? leadRepository.findAllByStatusAndDealerIdInOrderByCreatedAtDesc(status.trim().toUpperCase(), scopedDealerIds)
                    : leadRepository.findAllByDealerIdInOrderByCreatedAtDesc(scopedDealerIds);
        }
        return rows.stream().map(CrmService::toAdminView).toList();
    }

    @Transactional(readOnly = true)
    public PageResponse<CrmDtos.LeadAdminView> searchAdmin(
            String status, String q, int page, int size, HeroinePrincipal principal
    ) {
        List<UUID> scopedDealerIds = resolveScopedDealerIds(principal);
        String normStatus = (status == null || status.isBlank()) ? null : status.trim().toUpperCase();
        String normQ = (q == null || q.isBlank()) ? null : "%" + q.trim().toLowerCase() + "%";
        int safeSize = Math.min(Math.max(size, 1), 100);
        int safePage = Math.max(page, 0);
        PageRequest pageable = PageRequest.of(safePage, safeSize, Sort.by(Sort.Direction.DESC, "createdAt"));
        if (scopedDealerIds == null) {
            return PageResponse.from(
                    leadRepository.searchAdmin(normStatus, normQ, pageable).map(CrmService::toAdminView)
            );
        }
        if (scopedDealerIds.isEmpty()) {
            return PageResponse.from(Page.empty(pageable));
        }
        return PageResponse.from(
                leadRepository.searchAdminForDealers(normStatus, normQ, scopedDealerIds, pageable)
                        .map(CrmService::toAdminView)
        );
    }

    @Transactional(readOnly = true)
    public CrmDtos.LeadDetailView getLeadDetail(UUID id, HeroinePrincipal principal) {
        CrmLead lead = leadRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Lead not found"));
        assertLeadAccessible(lead, principal);
        List<CrmDtos.LeadNoteView> notes = noteRepository.findAllByLeadIdOrderByCreatedAtDesc(id)
                .stream().map(CrmService::toNoteView).toList();
        return new CrmDtos.LeadDetailView(toAdminView(lead), notes);
    }

    @Transactional
    public CrmDtos.LeadAdminView updateLeadStatus(UUID id, String rawStatus, HeroinePrincipal principal) {
        String next = rawStatus.trim().toUpperCase();
        if (!ALLOWED_STATUSES.contains(next)) {
            throw new BadRequestException("Unsupported lead status: " + next);
        }
        CrmLead lead = leadRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Lead not found"));
        assertLeadAccessible(lead, principal);
        UUID actorId = principal.userId();
        String prev = lead.getStatus();
        lead.setStatus(next);
        lead.setLastActivityAt(Instant.now());
        lead.setNotesCount(lead.getNotesCount() + 1);
        lead = leadRepository.save(lead);

        saveSystemNote(lead.getId(), actorId, "STATUS_CHANGE", "Status changed from " + prev + " to " + next);
        auditService.log(actorId, "CRM_LEAD_STATUS_UPDATED", "CRM_LEAD", lead.getId().toString(),
                "Status changed to " + next);
        return toAdminView(lead);
    }

    @Transactional
    public CrmDtos.LeadAdminView assignLead(UUID id, UUID assigneeUserId, HeroinePrincipal principal) {
        CrmLead lead = leadRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Lead not found"));
        assertLeadAccessible(lead, principal);
        UUID actorId = principal.userId();
        String assigneeLabel = "Unassigned";
        if (assigneeUserId != null) {
            User assignee = userRepository.findById(assigneeUserId)
                    .orElseThrow(() -> new ResourceNotFoundException("Assignee user not found"));
            assigneeLabel = (assignee.getFirstName() + " " + assignee.getLastName()).trim();
            if (assigneeLabel.isEmpty()) assigneeLabel = assignee.getEmail();
        }
        lead.setAssignedToUserId(assigneeUserId);
        lead.setLastActivityAt(Instant.now());
        lead.setNotesCount(lead.getNotesCount() + 1);
        lead = leadRepository.save(lead);

        saveSystemNote(lead.getId(), actorId, "ASSIGNMENT", "Assigned lead to " + assigneeLabel);
        auditService.log(actorId, "CRM_LEAD_ASSIGNED", "CRM_LEAD", lead.getId().toString(),
                "Assigned to " + assigneeLabel);
        return toAdminView(lead);
    }

    @Transactional
    public CrmDtos.LeadNoteView addNote(UUID id, CrmDtos.CreateLeadNoteRequest req, HeroinePrincipal principal) {
        String type = req.noteType().trim().toUpperCase();
        if (!ALLOWED_NOTE_TYPES.contains(type)) {
            throw new BadRequestException("Unsupported note type: " + type);
        }
        CrmLead lead = leadRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Lead not found"));
        assertLeadAccessible(lead, principal);
        UUID actorId = principal.userId();
        CrmLeadNote note = saveSystemNote(lead.getId(), actorId, type, req.content().trim());
        lead.setNotesCount(lead.getNotesCount() + 1);
        lead.setLastActivityAt(Instant.now());
        leadRepository.save(lead);

        auditService.log(actorId, "CRM_LEAD_NOTE_ADDED", "CRM_LEAD", lead.getId().toString(),
                "Added " + type + " follow-up");
        return toNoteView(note);
    }

    private CrmLeadNote saveSystemNote(UUID leadId, UUID actorId, String noteType, String content) {
        String authorName = "System";
        if (actorId != null) {
            authorName = userRepository.findById(actorId)
                    .map(u -> {
                        String full = (u.getFirstName() + " " + u.getLastName()).trim();
                        return full.isEmpty() ? u.getEmail() : full;
                    })
                    .orElse("Staff");
        }
        CrmLeadNote note = new CrmLeadNote();
        note.setLeadId(leadId);
        note.setAuthorId(actorId);
        note.setAuthorName(authorName);
        note.setNoteType(noteType);
        note.setContent(content);
        return noteRepository.save(note);
    }

    public static CrmDtos.LeadAdminView toAdminView(CrmLead l) {
        return new CrmDtos.LeadAdminView(
                l.getId(), l.getSource(), l.getTopic(), l.getFullName(),
                l.getEmail(), l.getPhone(), l.getCity(), l.getMessage(),
                l.getStatus(), l.getAssignedToUserId(), l.getInterestedVehicleSlug(),
                l.getNotesCount(), l.getLastActivityAt(), l.getCreatedAt()
        );
    }

    public static CrmDtos.LeadNoteView toNoteView(CrmLeadNote n) {
        return new CrmDtos.LeadNoteView(
                n.getId(), n.getLeadId(), n.getAuthorId(), n.getAuthorName(),
                n.getNoteType(), n.getContent(), n.getCreatedAt()
        );
    }
}
