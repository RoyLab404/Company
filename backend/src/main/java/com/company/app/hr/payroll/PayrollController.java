package com.company.app.hr.payroll;

import com.company.app.common.ApiResponse;
import com.company.app.security.CurrentUser;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/hr/payrolls")
public class PayrollController {

    private final PayrollService payrollService;

    public PayrollController(PayrollService payrollService) {
        this.payrollService = payrollService;
    }

    @GetMapping
    public ApiResponse<List<PayrollService.PayrollDto>> list(
            @RequestParam(required = false) String periodMonth,
            @AuthenticationPrincipal CurrentUser currentUser
    ) {
        return ApiResponse.ok(payrollService.list(periodMonth, currentUser));
    }

    @GetMapping("/search")
    public ApiResponse<Page<PayrollService.PayrollDto>> search(
            @RequestParam(required = false) String periodMonth,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @AuthenticationPrincipal CurrentUser currentUser
    ) {
        return ApiResponse.ok(payrollService.search(periodMonth, page, size, currentUser));
    }

    @GetMapping("/export")
    public ResponseEntity<byte[]> exportExcel(
            @RequestParam(required = false) String periodMonth,
            @AuthenticationPrincipal CurrentUser currentUser
    ) {
        byte[] bytes = payrollService.exportExcel(periodMonth, currentUser);
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=payrolls.xlsx")
                .contentType(MediaType.parseMediaType(
                        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"))
                .body(bytes);
    }

    @GetMapping("/{id}")
    @PreAuthorize("@accessGuard.canAccessPayroll(#id, authentication)")
    public ApiResponse<PayrollService.PayrollDto> getById(@PathVariable UUID id) {
        return ApiResponse.ok(payrollService.getById(id));
    }

    @GetMapping("/{id}/payslip")
    @PreAuthorize("@accessGuard.canAccessPayroll(#id, authentication)")
    public ResponseEntity<byte[]> downloadPayslip(@PathVariable UUID id) {
        byte[] pdf = payrollService.generatePayslipPdf(id);
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=payslip-" + id + ".pdf")
                .contentType(MediaType.APPLICATION_PDF)
                .body(pdf);
    }

    @PostMapping("/generate")
    @PreAuthorize("hasAnyRole('ADMIN', 'HR')")
    public ApiResponse<List<PayrollService.PayrollDto>> generate(
            @Valid @RequestBody PayrollService.GeneratePayrollRequest request
    ) {
        return ApiResponse.ok(payrollService.generateForMonth(request));
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("hasAnyRole('ADMIN', 'HR')")
    public ApiResponse<PayrollService.PayrollDto> updateStatus(
            @PathVariable UUID id,
            @Valid @RequestBody PayrollService.UpdatePayrollStatusRequest request
    ) {
        return ApiResponse.ok(payrollService.updateStatus(id, request.status()));
    }
}
