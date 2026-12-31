package com.company.app.sales.inquiry;

import com.company.app.common.ApiResponse;
import com.company.app.common.ResourceNotFoundException;
import com.company.app.security.audit.AuditLogService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/sales/inquiries")
public class InquiryController {

    private final ProductInquiryRepository inquiryRepository;
    private final AuditLogService auditLogService;

    public InquiryController(ProductInquiryRepository inquiryRepository, AuditLogService auditLogService) {
        this.inquiryRepository = inquiryRepository;
        this.auditLogService = auditLogService;
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    @Transactional(readOnly = true)
    public ApiResponse<List<ProductInquiry>> list() {
        return ApiResponse.ok(inquiryRepository.findAllByOrderByCreatedAtDesc());
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    @Transactional
    public ApiResponse<ProductInquiry> updateStatus(
            @PathVariable UUID id,
            @Valid @RequestBody UpdateInquiryStatusRequest request
    ) {
        ProductInquiry inquiry = inquiryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Inquiry not found"));
        inquiry.setStatus(request.status());
        ProductInquiry saved = inquiryRepository.save(inquiry);
        auditLogService.recordAllowed("INQUIRY_STATUS_CHANGED", "ProductInquiry", saved.getId().toString(),
                "Inquiry " + saved.getInquiryCode() + " -> " + request.status());
        return ApiResponse.ok(saved);
    }

    public record UpdateInquiryStatusRequest(
            @NotNull(message = "Status is required") InquiryStatus status
    ) {
    }
}
