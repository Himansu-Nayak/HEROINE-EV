package com.heroine.ev.admin;

import com.heroine.ev.common.audit.AuditLog;
import com.heroine.ev.common.audit.AuditLogRepository;
import com.heroine.ev.common.response.ApiResponse;
import com.heroine.ev.common.response.PageResponse;
import com.heroine.ev.common.security.HeroinePrincipal;
import com.heroine.ev.crm.CrmDtos;
import com.heroine.ev.crm.CrmLeadRepository;
import com.heroine.ev.crm.CrmService;
import com.heroine.ev.dealer.DealerDtos;
import com.heroine.ev.dealer.DealerRepository;
import com.heroine.ev.dealer.DealerService;
import com.heroine.ev.erp.DemoWorkspaceService;
import com.heroine.ev.identity.UserRepository;
import com.heroine.ev.notification.NotificationDispatcher;
import com.heroine.ev.notification.NotificationEvent;
import com.heroine.ev.notification.NotificationEventRepository;
import com.heroine.ev.notification.NotificationEventService;
import com.heroine.ev.notification.NotificationMetricsService;
import com.heroine.ev.reservation.ReservationDtos;
import com.heroine.ev.reservation.ReservationRepository;
import com.heroine.ev.reservation.ReservationService;
import com.heroine.ev.testride.TestRideDtos;
import com.heroine.ev.testride.TestRideRepository;
import com.heroine.ev.testride.TestRideService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/admin")
@Tag(name = "Admin Operations", description = "RBAC-protected CRM, dealer, booking, reservation, audit, and notification management")
public class AdminBusinessController {

    public record StaffMemberView(UUID id, String fullName, String email) {}

    public record DashboardSummaryView(
            long totalLeads,
            long newLeads,
            long contactedLeads,
            long qualifiedLeads,
            long followUpLeads,
            long convertedLeads,
            long lostLeads,
            long upcomingTestRides,
            long completedTestRides,
            long heldReservations,
            long confirmedReservations,
            long expiredReservations,
            long activeDealers,
            long totalDealers,
            long pendingNotifications,
            long failedNotifications,
            List<AuditLog> recentAuditLogs
    ) {}

    private final CrmService crmService;
    private final CrmLeadRepository leadRepository;
    private final DealerService dealerService;
    private final DealerRepository dealerRepository;
    private final TestRideService testRideService;
    private final TestRideRepository testRideRepository;
    private final ReservationService reservationService;
    private final ReservationRepository reservationRepository;
    private final NotificationEventRepository notificationRepository;
    private final NotificationEventService notificationService;
    private final NotificationDispatcher notificationDispatcher;
    private final NotificationMetricsService notificationMetrics;
    private final AuditLogRepository auditLogRepository;
    private final UserRepository userRepository;
    private final DemoWorkspaceService demoWorkspaceService;

    public AdminBusinessController(
            CrmService crmService,
            CrmLeadRepository leadRepository,
            DealerService dealerService,
            DealerRepository dealerRepository,
            TestRideService testRideService,
            TestRideRepository testRideRepository,
            ReservationService reservationService,
            ReservationRepository reservationRepository,
            NotificationEventRepository notificationRepository,
            NotificationEventService notificationService,
            NotificationDispatcher notificationDispatcher,
            NotificationMetricsService notificationMetrics,
            AuditLogRepository auditLogRepository,
            UserRepository userRepository,
            DemoWorkspaceService demoWorkspaceService
    ) {
        this.crmService = crmService;
        this.leadRepository = leadRepository;
        this.dealerService = dealerService;
        this.dealerRepository = dealerRepository;
        this.testRideService = testRideService;
        this.testRideRepository = testRideRepository;
        this.reservationService = reservationService;
        this.reservationRepository = reservationRepository;
        this.notificationRepository = notificationRepository;
        this.notificationService = notificationService;
        this.notificationDispatcher = notificationDispatcher;
        this.notificationMetrics = notificationMetrics;
        this.auditLogRepository = auditLogRepository;
        this.userRepository = userRepository;
        this.demoWorkspaceService = demoWorkspaceService;
    }

    @GetMapping("/dashboard/summary")
    @PreAuthorize("hasAuthority('ADMIN_USER_READ')")
    @Operation(summary = "Get real database-backed operational summary")
    public ApiResponse<DashboardSummaryView> dashboardSummary(@AuthenticationPrincipal HeroinePrincipal principal) {
        if (demoWorkspaceService.isDemo(principal)) {
            return ApiResponse.ok(demoWorkspaceService.adminDashboardSummary(), DemoWorkspaceService.DEMO_BANNER);
        }
        DashboardSummaryView summary = new DashboardSummaryView(
                leadRepository.count(),
                leadRepository.countByStatus("NEW"),
                leadRepository.countByStatus("CONTACTED"),
                leadRepository.countByStatus("QUALIFIED"),
                leadRepository.countByStatus("FOLLOW_UP"),
                leadRepository.countByStatus("CONVERTED"),
                leadRepository.countByStatus("LOST"),
                testRideRepository.countByStatus("SCHEDULED"),
                testRideRepository.countByStatus("COMPLETED"),
                reservationRepository.countByStatus("HELD"),
                reservationRepository.countByStatus("CONFIRMED"),
                reservationRepository.countByStatus("EXPIRED"),
                dealerRepository.countByActiveTrue(),
                dealerRepository.count(),
                notificationRepository.countByStatus("PENDING"),
                notificationRepository.countByStatus("FAILED"),
                auditLogRepository.findTop50ByOrderByCreatedAtDesc().stream().limit(10).toList()
        );
        return ApiResponse.ok(summary);
    }

    @GetMapping("/staff")
    @PreAuthorize("hasAuthority('ADMIN_USER_READ')")
    @Operation(summary = "List active staff members for CRM lead assignment")
    public ApiResponse<List<StaffMemberView>> listStaff(@AuthenticationPrincipal HeroinePrincipal principal) {
        if (demoWorkspaceService.isDemo(principal)) {
            return ApiResponse.ok(List.of(new StaffMemberView(
                    UUID.fromString("00000000-0000-4000-8000-00000000d001"),
                    "Demo Staff",
                    "demo.staff@heroineev.com"
            )), DemoWorkspaceService.DEMO_BANNER);
        }
        List<StaffMemberView> staff = userRepository.findAllActiveStaff().stream()
                .map(u -> {
                    String name = (u.getFirstName() + " " + u.getLastName()).trim();
                    return new StaffMemberView(u.getId(), name.isEmpty() ? u.getEmail() : name, u.getEmail());
                })
                .toList();
        return ApiResponse.ok(staff);
    }

    @GetMapping("/leads")
    @PreAuthorize("hasAuthority('ADMIN_USER_READ')")
    @Operation(summary = "List CRM leads")
    public ApiResponse<List<CrmDtos.LeadAdminView>> listLeads(
            @RequestParam(required = false) String status,
            @AuthenticationPrincipal HeroinePrincipal principal
    ) {
        if (demoWorkspaceService.isDemo(principal)) {
            return ApiResponse.ok(demoWorkspaceService.listDemoLeads(), DemoWorkspaceService.DEMO_BANNER);
        }
        return ApiResponse.ok(crmService.listLeads(status, principal));
    }

    @GetMapping("/leads/paged")
    @PreAuthorize("hasAuthority('ADMIN_USER_READ')")
    @Operation(summary = "Search and paginate CRM leads")
    public ApiResponse<PageResponse<CrmDtos.LeadAdminView>> listLeadsPaged(
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String q,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @AuthenticationPrincipal HeroinePrincipal principal
    ) {
        if (demoWorkspaceService.isDemo(principal)) {
            return ApiResponse.ok(demoWorkspaceService.pageOf(demoWorkspaceService.listDemoLeads(), page, size), DemoWorkspaceService.DEMO_BANNER);
        }
        return ApiResponse.ok(crmService.searchAdmin(status, q, page, size, principal));
    }

    @GetMapping("/leads/{id}")
    @PreAuthorize("hasAuthority('ADMIN_USER_READ')")
    @Operation(summary = "Get CRM lead detail and activity notes")
    public ApiResponse<CrmDtos.LeadDetailView> getLead(
            @PathVariable UUID id,
            @AuthenticationPrincipal HeroinePrincipal principal
    ) {
        if (demoWorkspaceService.isDemo(principal)) {
            return ApiResponse.ok(demoWorkspaceService.getDemoLeadDetail(id), DemoWorkspaceService.DEMO_BANNER);
        }
        return ApiResponse.ok(crmService.getLeadDetail(id, principal));
    }

    @PatchMapping("/leads/{id}/status")
    @PreAuthorize("hasAuthority('ADMIN_USER_UPDATE')")
    @Operation(summary = "Update CRM lead pipeline status")
    public ApiResponse<CrmDtos.LeadAdminView> updateLeadStatus(
            @PathVariable UUID id,
            @Valid @RequestBody CrmDtos.UpdateLeadStatusRequest req,
            @AuthenticationPrincipal HeroinePrincipal principal
    ) {
        if (demoWorkspaceService.isDemo(principal)) {
            return ApiResponse.ok(demoWorkspaceService.updateDemoLeadStatus(id, req.status(), principal.userId()), DemoWorkspaceService.DEMO_BANNER);
        }
        return ApiResponse.ok(crmService.updateLeadStatus(id, req.status(), principal), "Lead status updated");
    }

    @PatchMapping("/leads/{id}/assign")
    @PreAuthorize("hasAuthority('ADMIN_USER_UPDATE')")
    @Operation(summary = "Assign CRM lead to a staff member")
    public ApiResponse<CrmDtos.LeadAdminView> assignLead(
            @PathVariable UUID id,
            @RequestBody CrmDtos.AssignLeadRequest req,
            @AuthenticationPrincipal HeroinePrincipal principal
    ) {
        if (demoWorkspaceService.isDemo(principal)) {
            return ApiResponse.ok(demoWorkspaceService.assignDemoLead(id, req.assigneeUserId(), principal.userId()), DemoWorkspaceService.DEMO_BANNER);
        }
        return ApiResponse.ok(crmService.assignLead(id, req.assigneeUserId(), principal), "Lead assigned");
    }

    @PostMapping("/leads/{id}/notes")
    @PreAuthorize("hasAuthority('ADMIN_USER_UPDATE')")
    @Operation(summary = "Add follow-up note or interaction to a CRM lead")
    public ResponseEntity<ApiResponse<CrmDtos.LeadNoteView>> addLeadNote(
            @PathVariable UUID id,
            @Valid @RequestBody CrmDtos.CreateLeadNoteRequest req,
            @AuthenticationPrincipal HeroinePrincipal principal
    ) {
        if (demoWorkspaceService.isDemo(principal)) {
            return ResponseEntity.status(HttpStatus.CREATED)
                    .body(ApiResponse.ok(demoWorkspaceService.addDemoLeadNote(id, req, principal.userId()), DemoWorkspaceService.DEMO_BANNER));
        }
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(crmService.addNote(id, req, principal), "Note added"));
    }

    @GetMapping("/test-rides")
    @PreAuthorize("hasAuthority('ADMIN_USER_READ')")
    @Operation(summary = "List all test ride bookings")
    public ApiResponse<List<TestRideDtos.TestRideView>> listTestRides(@AuthenticationPrincipal HeroinePrincipal principal) {
        if (demoWorkspaceService.isDemo(principal)) {
            return ApiResponse.ok(demoWorkspaceService.listDemoTestRides(), DemoWorkspaceService.DEMO_BANNER);
        }
        return ApiResponse.ok(testRideService.listAll());
    }

    @GetMapping("/test-rides/paged")
    @PreAuthorize("hasAuthority('ADMIN_USER_READ')")
    @Operation(summary = "Search and paginate test ride bookings")
    public ApiResponse<PageResponse<TestRideDtos.TestRideView>> listTestRidesPaged(
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String q,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @AuthenticationPrincipal HeroinePrincipal principal
    ) {
        if (demoWorkspaceService.isDemo(principal)) {
            return ApiResponse.ok(demoWorkspaceService.pageOf(demoWorkspaceService.listDemoTestRides(), page, size), DemoWorkspaceService.DEMO_BANNER);
        }
        return ApiResponse.ok(testRideService.searchAdmin(status, q, page, size));
    }

    @PatchMapping("/test-rides/{id}/status")
    @PreAuthorize("hasAuthority('ADMIN_USER_UPDATE')")
    @Operation(summary = "Update test ride booking status")
    public ApiResponse<TestRideDtos.TestRideView> updateTestRideStatus(
            @PathVariable UUID id,
            @Valid @RequestBody TestRideDtos.UpdateTestRideStatusRequest req,
            @AuthenticationPrincipal HeroinePrincipal principal
    ) {
        if (demoWorkspaceService.isDemo(principal)) {
            return ApiResponse.ok(demoWorkspaceService.updateDemoTestRideStatus(id, req.status(), principal.userId()), DemoWorkspaceService.DEMO_BANNER);
        }
        return ApiResponse.ok(testRideService.updateStatus(id, req.status(), principal.userId()), "Test ride updated");
    }

    @GetMapping("/reservations")
    @PreAuthorize("hasAuthority('ADMIN_USER_READ')")
    @Operation(summary = "List all vehicle reservations")
    public ApiResponse<List<ReservationDtos.ReservationView>> listReservations(@AuthenticationPrincipal HeroinePrincipal principal) {
        if (demoWorkspaceService.isDemo(principal)) {
            return ApiResponse.ok(demoWorkspaceService.listDemoReservations(), DemoWorkspaceService.DEMO_BANNER);
        }
        return ApiResponse.ok(reservationService.listAll());
    }

    @GetMapping("/reservations/paged")
    @PreAuthorize("hasAuthority('ADMIN_USER_READ')")
    @Operation(summary = "Search and paginate vehicle reservations")
    public ApiResponse<PageResponse<ReservationDtos.ReservationView>> listReservationsPaged(
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String q,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @AuthenticationPrincipal HeroinePrincipal principal
    ) {
        if (demoWorkspaceService.isDemo(principal)) {
            return ApiResponse.ok(demoWorkspaceService.pageOf(demoWorkspaceService.listDemoReservations(), page, size), DemoWorkspaceService.DEMO_BANNER);
        }
        return ApiResponse.ok(reservationService.searchAdmin(status, q, page, size));
    }

    @PatchMapping("/reservations/{id}/status")
    @PreAuthorize("hasAuthority('ADMIN_USER_UPDATE')")
    @Operation(summary = "Update vehicle reservation status")
    public ApiResponse<ReservationDtos.ReservationView> updateReservationStatus(
            @PathVariable UUID id,
            @Valid @RequestBody ReservationDtos.UpdateReservationStatusRequest req,
            @AuthenticationPrincipal HeroinePrincipal principal
    ) {
        if (demoWorkspaceService.isDemo(principal)) {
            return ApiResponse.ok(demoWorkspaceService.updateDemoReservationStatus(id, req.status(), principal.userId()), DemoWorkspaceService.DEMO_BANNER);
        }
        return ApiResponse.ok(reservationService.updateStatus(id, req.status(), principal.userId()), "Reservation updated");
    }

    @PostMapping("/reservations/expire-overdue")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Expire overdue HELD reservations whose hold window has elapsed")
    public ApiResponse<Map<String, Integer>> expireOverdueReservations(
            @AuthenticationPrincipal HeroinePrincipal principal
    ) {
        if (demoWorkspaceService.isDemo(principal)) {
            return ApiResponse.ok(Map.of("expiredCount", 0), DemoWorkspaceService.DEMO_BANNER);
        }
        int expired = reservationService.expireOverdueHolds(principal.userId());
        return ApiResponse.ok(Map.of("expiredCount", expired), "Overdue holds processed");
    }

    @GetMapping("/dealers")
    @PreAuthorize("hasAuthority('ADMIN_USER_READ')")
    @Operation(summary = "List all dealer studios with optional filters")
    public ApiResponse<List<DealerDtos.DealerView>> listAdminDealers(
            @RequestParam(required = false) String city,
            @RequestParam(required = false) Boolean active,
            @RequestParam(required = false) String q,
            @AuthenticationPrincipal HeroinePrincipal principal
    ) {
        if (demoWorkspaceService.isDemo(principal)) {
            return ApiResponse.ok(demoWorkspaceService.listDemoDealers(), DemoWorkspaceService.DEMO_BANNER);
        }
        return ApiResponse.ok(dealerService.listAdminDealers(city, active, q));
    }

    @GetMapping("/dealers/{id}")
    @PreAuthorize("hasAuthority('ADMIN_USER_READ')")
    @Operation(summary = "Get dealer studio by ID")
    public ApiResponse<DealerDtos.DealerView> getDealer(
            @PathVariable UUID id,
            @AuthenticationPrincipal HeroinePrincipal principal
    ) {
        if (demoWorkspaceService.isDemo(principal)) {
            return ApiResponse.ok(demoWorkspaceService.listDemoDealers().stream()
                    .filter(d -> d.id().equals(id)).findFirst()
                    .orElse(demoWorkspaceService.listDemoDealers().getFirst()), DemoWorkspaceService.DEMO_BANNER);
        }
        return ApiResponse.ok(dealerService.getById(id));
    }

    @PostMapping("/dealers")
    @PreAuthorize("hasRole('ADMIN') and hasAuthority('ADMIN_USER_UPDATE')")
    @Operation(summary = "Create a new dealer studio")
    public ResponseEntity<ApiResponse<DealerDtos.DealerView>> createDealer(
            @Valid @RequestBody DealerDtos.CreateDealerRequest req,
            @AuthenticationPrincipal HeroinePrincipal principal
    ) {
        if (demoWorkspaceService.isDemo(principal)) {
            return ResponseEntity.status(HttpStatus.CREATED)
                    .body(ApiResponse.ok(demoWorkspaceService.createDemoDealer(req, principal.userId()), DemoWorkspaceService.DEMO_BANNER));
        }
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(dealerService.createDealer(req, principal.userId()), "Dealer created"));
    }

    @PutMapping("/dealers/{id}")
    @PreAuthorize("hasRole('ADMIN') and hasAuthority('ADMIN_USER_UPDATE')")
    @Operation(summary = "Update dealer studio details")
    public ApiResponse<DealerDtos.DealerView> updateDealer(
            @PathVariable UUID id,
            @Valid @RequestBody DealerDtos.UpdateDealerRequest req,
            @AuthenticationPrincipal HeroinePrincipal principal
    ) {
        if (demoWorkspaceService.isDemo(principal)) {
            return ApiResponse.ok(demoWorkspaceService.listDemoDealers().getFirst(), DemoWorkspaceService.DEMO_BANNER);
        }
        return ApiResponse.ok(dealerService.updateDealer(id, req, principal.userId()), "Dealer updated");
    }

    @PatchMapping("/dealers/{id}/status")
    @PreAuthorize("hasRole('ADMIN') and hasAuthority('ADMIN_USER_UPDATE')")
    @Operation(summary = "Activate or deactivate a dealer studio")
    public ApiResponse<DealerDtos.DealerView> updateDealerStatus(
            @PathVariable UUID id,
            @RequestBody DealerDtos.UpdateDealerStatusRequest req,
            @AuthenticationPrincipal HeroinePrincipal principal
    ) {
        if (demoWorkspaceService.isDemo(principal)) {
            return ApiResponse.ok(demoWorkspaceService.listDemoDealers().getFirst(), DemoWorkspaceService.DEMO_BANNER);
        }
        return ApiResponse.ok(dealerService.updateStatus(id, req.active(), principal.userId()), "Dealer status updated");
    }

    @GetMapping("/notifications")
    @PreAuthorize("hasAuthority('ADMIN_AUDIT_READ')")
    @Operation(summary = "List latest 50 queued notification events")
    public ApiResponse<List<NotificationEvent>> listNotifications() {
        return ApiResponse.ok(notificationRepository.findTop50ByOrderByCreatedAtDesc());
    }

    public record NotificationMetricsResponse(
            NotificationMetricsService.Snapshot metrics,
            Map<String, Boolean> providerConfigured
    ) {}

    @GetMapping("/notifications/paged")
    @PreAuthorize("hasAuthority('ADMIN_AUDIT_READ')")
    @Operation(summary = "Search and paginate notification outbox events")
    public ApiResponse<PageResponse<NotificationEvent>> listNotificationsPaged(
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String channel,
            @RequestParam(required = false) String q,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        return ApiResponse.ok(notificationService.searchAdmin(status, channel, q, page, size));
    }

    @GetMapping("/notifications/metrics")
    @PreAuthorize("hasAuthority('ADMIN_AUDIT_READ')")
    @Operation(summary = "Get notification outbox metrics and provider configuration status")
    public ApiResponse<NotificationMetricsResponse> notificationMetrics() {
        var snapshot = notificationMetrics.snapshot(
                notificationRepository.countByStatus("PENDING"),
                notificationRepository.countByStatus("PROCESSING"),
                notificationRepository.countByStatus("DELIVERED"),
                notificationRepository.countByStatus("FAILED") + notificationRepository.countByStatus("DEAD_LETTER"),
                notificationRepository.countByStatus("NOT_CONFIGURED")
        );
        return ApiResponse.ok(new NotificationMetricsResponse(snapshot, notificationDispatcher.getProviderConfigurationStatus()));
    }

    @PostMapping("/notifications/{id}/retry")
    @PreAuthorize("hasRole('ADMIN') and hasAuthority('ADMIN_AUDIT_READ')")
    @Operation(summary = "Re-queue a failed or pending notification event for retry")
    public ApiResponse<NotificationEvent> retryNotification(
            @PathVariable UUID id,
            @AuthenticationPrincipal HeroinePrincipal principal
    ) {
        return ApiResponse.ok(notificationService.requeueForRetry(id, principal.userId()), "Notification re-queued");
    }

    @GetMapping("/audit-logs/paged")
    @PreAuthorize("hasAuthority('ADMIN_AUDIT_READ')")
    @Operation(summary = "List paginated audit logs")
    public ApiResponse<PageResponse<AuditLog>> listAuditLogsPaged(
            @RequestParam(required = false) String entityType,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "25") int size,
            @AuthenticationPrincipal HeroinePrincipal principal
    ) {
        if (demoWorkspaceService.isDemo(principal)) {
            return ApiResponse.ok(demoWorkspaceService.pageOf(List.<AuditLog>of(), page, size), DemoWorkspaceService.DEMO_BANNER);
        }
        int safeSize = Math.min(Math.max(size, 1), 100);
        int safePage = Math.max(page, 0);
        var p = (entityType == null || entityType.isBlank())
                ? auditLogRepository.findAllByOrderByCreatedAtDesc(PageRequest.of(safePage, safeSize))
                : auditLogRepository.findAllByEntityTypeOrderByCreatedAtDesc(entityType.trim().toUpperCase(), PageRequest.of(safePage, safeSize));
        return ApiResponse.ok(PageResponse.from(p));
    }
}
