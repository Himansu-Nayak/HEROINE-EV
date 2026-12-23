package com.heroine.ev.testride;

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
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@Tag(name = "Test Rides", description = "Test ride scheduling, pass lookup, and customer booking history")
public class TestRideController {

    private final TestRideService testRideService;
    private final DemoWorkspaceService demoWorkspaceService;

    public TestRideController(TestRideService testRideService, DemoWorkspaceService demoWorkspaceService) {
        this.testRideService = testRideService;
        this.demoWorkspaceService = demoWorkspaceService;
    }

    @PostMapping("/api/v1/test-rides")
    @Operation(summary = "Schedule a test ride booking")
    public ResponseEntity<ApiResponse<TestRideDtos.TestRideView>> create(
            @Valid @RequestBody TestRideDtos.CreateTestRideRequest request,
            @AuthenticationPrincipal HeroinePrincipal principal,
            HttpServletRequest httpReq
    ) {
        String ip = httpReq.getRemoteAddr() != null ? httpReq.getRemoteAddr() : "unknown";
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(testRideService.createBooking(request, principal, ip), "Test ride scheduled"));
    }

    @GetMapping("/api/v1/test-rides/pass/{passCode}")
    @Operation(summary = "Look up a test ride boarding pass by passCode")
    public ApiResponse<TestRideDtos.TestRideView> getByPassCode(
            @PathVariable String passCode,
            HttpServletRequest httpReq
    ) {
        String ip = httpReq.getRemoteAddr() != null ? httpReq.getRemoteAddr() : "unknown";
        return ApiResponse.ok(testRideService.getByPassCode(passCode, ip));
    }

    @GetMapping("/api/v1/account/test-rides")
    @PreAuthorize("hasAuthority('CUSTOMER_PROFILE_READ')")
    @Operation(summary = "List test ride bookings for authenticated customer")
    public ApiResponse<List<TestRideDtos.TestRideView>> listMine(
            @AuthenticationPrincipal HeroinePrincipal principal
    ) {
        if (demoWorkspaceService.isDemo(principal)) {
            return ApiResponse.ok(demoWorkspaceService.listDemoTestRides(), DemoWorkspaceService.DEMO_BANNER);
        }
        return ApiResponse.ok(testRideService.listForUser(principal.userId()));
    }

    @PostMapping("/api/v1/account/test-rides/{passCode}/cancel")
    @PreAuthorize("hasAuthority('CUSTOMER_PROFILE_READ')")
    @Operation(summary = "Cancel a scheduled test ride booking owned by the authenticated customer")
    public ApiResponse<TestRideDtos.TestRideView> cancelMine(
            @PathVariable String passCode,
            @AuthenticationPrincipal HeroinePrincipal principal
    ) {
        return ApiResponse.ok(
                testRideService.cancelForUser(passCode, principal.userId()),
                "Test ride cancelled"
        );
    }

    @PostMapping("/api/v1/account/test-rides/{passCode}/reschedule")
    @PreAuthorize("hasAuthority('CUSTOMER_PROFILE_READ')")
    @Operation(summary = "Reschedule a scheduled test ride booking owned by the authenticated customer")
    public ApiResponse<TestRideDtos.TestRideView> rescheduleMine(
            @PathVariable String passCode,
            @Valid @RequestBody TestRideDtos.RescheduleTestRideRequest request,
            @AuthenticationPrincipal HeroinePrincipal principal
    ) {
        return ApiResponse.ok(
                testRideService.rescheduleForUser(passCode, principal.userId(), request),
                "Test ride rescheduled"
        );
    }
}
