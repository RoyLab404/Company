package com.company.app.hr.attendance;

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
@RequestMapping("/api/hr/attendances")
public class AttendanceController {

    private final AttendanceService attendanceService;

    public AttendanceController(AttendanceService attendanceService) {
        this.attendanceService = attendanceService;
    }

    @GetMapping
    public ApiResponse<List<AttendanceService.AttendanceDto>> list(@AuthenticationPrincipal CurrentUser currentUser) {
        return ApiResponse.ok(attendanceService.list(currentUser));
    }

    @PostMapping
    public ApiResponse<AttendanceService.AttendanceDto> submit(
            @Valid @RequestBody AttendanceService.CreateAttendanceRequest request,
            @AuthenticationPrincipal CurrentUser currentUser
    ) {
        return ApiResponse.ok(attendanceService.submit(request, currentUser));
    }

    @PatchMapping("/{id}/approve")
    @PreAuthorize("@accessGuard.canManageAttendance(#id, authentication)")
    public ApiResponse<AttendanceService.AttendanceDto> approve(
            @PathVariable UUID id,
            @AuthenticationPrincipal CurrentUser currentUser
    ) {
        return ApiResponse.ok(attendanceService.reviewLeave(id, true, currentUser));
    }

    @PatchMapping("/{id}/reject")
    @PreAuthorize("@accessGuard.canManageAttendance(#id, authentication)")
    public ApiResponse<AttendanceService.AttendanceDto> reject(
            @PathVariable UUID id,
            @AuthenticationPrincipal CurrentUser currentUser
    ) {
        return ApiResponse.ok(attendanceService.reviewLeave(id, false, currentUser));
    }
}
