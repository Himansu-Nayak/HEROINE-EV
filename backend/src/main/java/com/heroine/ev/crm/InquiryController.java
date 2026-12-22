package com.heroine.ev.crm;

import com.heroine.ev.common.response.ApiResponse;
import com.heroine.ev.common.security.HeroinePrincipal;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/inquiries")
@Tag(name = "Inquiries & CRM", description = "Customer inquiries feeding CRM lead pipeline")
public class InquiryController {

    private final CrmService crmService;

    public InquiryController(CrmService crmService) {
        this.crmService = crmService;
    }

    @PostMapping
    @Operation(summary = "Submit a customer inquiry")
    public ResponseEntity<ApiResponse<CrmDtos.InquiryReceipt>> submit(
            @Valid @RequestBody CrmDtos.CreateInquiryRequest request,
            @AuthenticationPrincipal HeroinePrincipal principal,
            HttpServletRequest httpReq
    ) {
        String ip = httpReq.getRemoteAddr() != null ? httpReq.getRemoteAddr() : "unknown";
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(crmService.submitInquiry(request, principal, ip), "Inquiry received"));
    }
}
