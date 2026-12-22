package com.heroine.ev.crm;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public final class CrmDtos {

    private CrmDtos() {}

    public record CreateInquiryRequest(
            @NotBlank @Size(max = 80) String topic,
            @NotBlank @Size(min = 2, max = 120) String fullName,
            @NotBlank @Email @Size(max = 255) String email,
            @Size(max = 32) String phone,
            @Size(max = 80) String city,
            @NotBlank @Size(min = 10, max = 1000) String message
    ) {}

    public record InquiryReceipt(
            UUID leadId,
            String status,
            Instant createdAt
    ) {}

    public record LeadAdminView(
            UUID id,
            String source,
            String topic,
            String fullName,
            String email,
            String phone,
            String city,
            String message,
            String status,
            UUID assignedToUserId,
            String interestedVehicleSlug,
            int notesCount,
            Instant lastActivityAt,
            Instant createdAt
    ) {}

    public record LeadNoteView(
            UUID id,
            UUID leadId,
            UUID authorId,
            String authorName,
            String noteType,
            String content,
            Instant createdAt
    ) {}

    public record LeadDetailView(
            LeadAdminView lead,
            List<LeadNoteView> notes
    ) {}

    public record UpdateLeadStatusRequest(@NotBlank String status) {}

    public record AssignLeadRequest(UUID assigneeUserId) {}

    public record CreateLeadNoteRequest(
            @NotBlank @Size(max = 32) String noteType,
            @NotBlank @Size(min = 2, max = 1500) String content
    ) {}
}
