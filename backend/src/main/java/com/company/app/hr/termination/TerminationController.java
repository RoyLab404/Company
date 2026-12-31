package com.company.app.hr.termination;

import com.company.app.common.ApiResponse;
import com.company.app.security.CurrentUser;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/hr/terminations")
public class TerminationController {

    private final TerminationService terminationService;

    public TerminationController(TerminationService terminationService) {
        this.terminationService = terminationService;
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'HR', 'MANAGER')")
    public ApiResponse<List<TerminationService.TerminationDto>> list(@AuthenticationPrincipal CurrentUser currentUser) {
        return ApiResponse.ok(terminationService.list(currentUser));
    }

    @PostMapping
    @PreAuthorize("@accessGuard.canProposeTermination(#request.employeeId(), authentication)")
    public ApiResponse<TerminationService.TerminationDto> propose(
            @Valid @RequestBody TerminationService.CreateTerminationRequest request,
            @AuthenticationPrincipal CurrentUser currentUser
    ) {
        return ApiResponse.ok(terminationService.propose(request, currentUser));
    }

    @PatchMapping("/{id}/approve")
    @PreAuthorize("hasRole('ADMIN')")
    public ApiResponse<TerminationService.TerminationDto> approve(
            @PathVariable UUID id,
            @RequestBody(required = false) TerminationService.ReviewTerminationRequest request,
            @AuthenticationPrincipal CurrentUser currentUser
    ) {
        return ApiResponse.ok(terminationService.approve(id, request, currentUser));
    }

    @PatchMapping("/{id}/reject")
    @PreAuthorize("hasRole('ADMIN')")
    public ApiResponse<TerminationService.TerminationDto> reject(
            @PathVariable UUID id,
            @RequestBody(required = false) TerminationService.ReviewTerminationRequest request,
            @AuthenticationPrincipal CurrentUser currentUser
    ) {
        return ApiResponse.ok(terminationService.reject(id, request, currentUser));
    }

    @PatchMapping("/{id}/execute")
    @PreAuthorize("hasAnyRole('ADMIN', 'HR')")
    public ApiResponse<TerminationService.TerminationDto> execute(
            @PathVariable UUID id,
            @AuthenticationPrincipal CurrentUser currentUser
    ) {
        return ApiResponse.ok(terminationService.execute(id, currentUser));
    }
}
