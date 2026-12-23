package com.heroine.ev.reservation;

import com.heroine.ev.common.response.ApiResponse;
import com.heroine.ev.common.security.HeroinePrincipal;
import com.heroine.ev.erp.DemoWorkspaceService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@Tag(name = "Reservations", description = "Vehicle allocation reservations and customer order tracking")
public class ReservationController {

    private final ReservationService reservationService;
    private final DemoWorkspaceService demoWorkspaceService;

    public ReservationController(ReservationService reservationService, DemoWorkspaceService demoWorkspaceService) {
        this.reservationService = reservationService;
        this.demoWorkspaceService = demoWorkspaceService;
    }

    @PostMapping("/api/v1/reservations")
    @Operation(summary = "Create a vehicle reservation hold (non-payment allocation)")
    public ResponseEntity<ApiResponse<ReservationDtos.ReservationView>> create(
            @Valid @RequestBody ReservationDtos.CreateReservationRequest request,
            @AuthenticationPrincipal HeroinePrincipal principal,
            HttpServletRequest httpReq
    ) {
        String ip = httpReq.getRemoteAddr() != null ? httpReq.getRemoteAddr() : "unknown";
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(reservationService.createReservation(request, principal, ip), "Reservation held"));
    }

    @GetMapping("/api/v1/account/reservations")
    @PreAuthorize("hasAuthority('CUSTOMER_PROFILE_READ')")
    @Operation(summary = "List reservations for authenticated customer")
    public ApiResponse<List<ReservationDtos.ReservationView>> listMine(
            @AuthenticationPrincipal HeroinePrincipal principal
    ) {
        if (demoWorkspaceService.isDemo(principal)) {
            return ApiResponse.ok(demoWorkspaceService.listDemoReservations(), DemoWorkspaceService.DEMO_BANNER);
        }
        return ApiResponse.ok(reservationService.listForUser(principal.userId()));
    }
}
