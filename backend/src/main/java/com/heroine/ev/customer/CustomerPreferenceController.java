package com.heroine.ev.customer;

import com.heroine.ev.common.audit.AuditService;
import com.heroine.ev.common.response.ApiResponse;
import com.heroine.ev.common.security.HeroinePrincipal;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;

@RestController
@RequestMapping("/api/v1/account/preferences")
public class CustomerPreferenceController {

    public record CommunicationPreferencesView(
            boolean emailUpdates,
            boolean whatsappUpdates,
            boolean smsUpdates,
            boolean essentialTransactional,
            Instant updatedAt
    ) {}

    public record UpdateCommunicationPreferencesRequest(
            boolean emailUpdates,
            boolean whatsappUpdates,
            boolean smsUpdates
    ) {}

    private final CustomerCommunicationPreferenceRepository repository;
    private final AuditService auditService;

    public CustomerPreferenceController(
            CustomerCommunicationPreferenceRepository repository,
            AuditService auditService
    ) {
        this.repository = repository;
        this.auditService = auditService;
    }

    @GetMapping
    @PreAuthorize("hasAuthority('CUSTOMER_PROFILE_READ')")
    @Transactional(readOnly = true)
    public ApiResponse<CommunicationPreferencesView> getMyPreferences(
            @AuthenticationPrincipal HeroinePrincipal principal
    ) {
        var pref = repository.findById(principal.userId()).orElseGet(() -> {
            var p = new CustomerCommunicationPreference();
            p.setUserId(principal.userId());
            return p;
        });
        return ApiResponse.ok(toView(pref));
    }

    @PutMapping
    @PreAuthorize("hasAuthority('CUSTOMER_PROFILE_UPDATE')")
    @Transactional
    public ApiResponse<CommunicationPreferencesView> updateMyPreferences(
            @RequestBody UpdateCommunicationPreferencesRequest req,
            @AuthenticationPrincipal HeroinePrincipal principal
    ) {
        var pref = repository.findById(principal.userId()).orElseGet(() -> {
            var p = new CustomerCommunicationPreference();
            p.setUserId(principal.userId());
            return p;
        });
        pref.setEmailUpdates(req.emailUpdates());
        pref.setWhatsappUpdates(req.whatsappUpdates());
        pref.setSmsUpdates(req.smsUpdates());
        pref.setEssentialTransactional(true);
        pref = repository.save(pref);
        auditService.log(principal.userId(), "CUSTOMER_PREFERENCES_UPDATED", "USER",
                principal.userId().toString(), "Updated communication channel preferences");
        return ApiResponse.ok(toView(pref), "Communication preferences updated");
    }

    private static CommunicationPreferencesView toView(CustomerCommunicationPreference p) {
        return new CommunicationPreferencesView(
                p.isEmailUpdates(),
                p.isWhatsappUpdates(),
                p.isSmsUpdates(),
                p.isEssentialTransactional(),
                p.getUpdatedAt()
        );
    }
}
