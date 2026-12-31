package com.company.app.hr.attendance;

import com.company.app.common.BusinessRuleException;
import com.company.app.common.ResourceNotFoundException;
import com.company.app.hr.employee.Employee;
import com.company.app.hr.employee.EmployeeRepository;
import com.company.app.security.CurrentUser;
import com.company.app.security.audit.AuditLogService;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class AttendanceService {

    private final AttendanceRepository attendanceRepository;
    private final EmployeeRepository employeeRepository;
    private final AuditLogService auditLogService;

    public AttendanceService(
            AttendanceRepository attendanceRepository,
            EmployeeRepository employeeRepository,
            AuditLogService auditLogService
    ) {
        this.attendanceRepository = attendanceRepository;
        this.employeeRepository = employeeRepository;
        this.auditLogService = auditLogService;
    }

    @Transactional(readOnly = true)
    public List<AttendanceDto> list(CurrentUser currentUser) {
        Map<UUID, Employee> empMap = employeeRepository.findAll().stream()
                .collect(Collectors.toMap(Employee::getId, Function.identity()));
        return attendanceRepository.findAllByOrderByWorkDateDescCreatedAtDesc().stream()
                .filter(a -> currentUser.isAdmin()
                        || currentUser.isHr()
                        || (currentUser.isManager() && a.getDepartmentId().equals(currentUser.departmentId()))
                        || a.getEmployeeId().equals(currentUser.employeeId()))
                .map(a -> toDto(a, empMap.get(a.getEmployeeId())))
                .toList();
    }

    @Transactional
    public AttendanceDto submit(CreateAttendanceRequest request, CurrentUser currentUser) {
        if (request.status() != AttendanceStatus.PRESENT && request.status() != AttendanceStatus.LEAVE_REQUESTED) {
            throw new BusinessRuleException("Initial attendance status must be PRESENT or LEAVE_REQUESTED");
        }
        if (attendanceRepository.findByEmployeeIdAndWorkDate(currentUser.employeeId(), request.workDate()).isPresent()) {
            throw new BusinessRuleException("Attendance already logged for date: " + request.workDate());
        }

        Attendance attendance = new Attendance();
        attendance.setEmployeeId(currentUser.employeeId());
        attendance.setDepartmentId(currentUser.departmentId());
        attendance.setWorkDate(request.workDate());
        attendance.setStatus(request.status());
        attendance.setWorkHours(request.status() == AttendanceStatus.LEAVE_REQUESTED
                ? BigDecimal.ZERO
                : (request.workHours() != null ? request.workHours() : new BigDecimal("8.00")));
        attendance.setNote(request.note());

        Attendance saved = attendanceRepository.save(attendance);
        Employee emp = employeeRepository.findById(currentUser.employeeId()).orElse(null);
        return toDto(saved, emp);
    }

    @Transactional
    public AttendanceDto reviewLeave(UUID id, boolean approve, CurrentUser currentUser) {
        Attendance attendance = attendanceRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Attendance record not found"));
        if (attendance.getStatus() != AttendanceStatus.LEAVE_REQUESTED) {
            throw new BusinessRuleException("Only LEAVE_REQUESTED records can be approved or rejected");
        }
        attendance.setStatus(approve ? AttendanceStatus.LEAVE_APPROVED : AttendanceStatus.LEAVE_REJECTED);
        attendance.setApprovedBy(currentUser.employeeId());
        Attendance saved = attendanceRepository.save(attendance);

        auditLogService.recordAllowed(
                approve ? "LEAVE_APPROVED" : "LEAVE_REJECTED",
                "Attendance",
                saved.getId().toString(),
                "Reviewed attendance for employee " + saved.getEmployeeId()
        );
        Employee emp = employeeRepository.findById(saved.getEmployeeId()).orElse(null);
        return toDto(saved, emp);
    }

    private AttendanceDto toDto(Attendance a, Employee emp) {
        return new AttendanceDto(
                a.getId(),
                a.getEmployeeId(),
                emp != null ? emp.getFullName() : null,
                emp != null ? emp.getEmployeeCode() : null,
                a.getDepartmentId(),
                a.getWorkDate(),
                a.getStatus(),
                a.getWorkHours(),
                a.getNote(),
                a.getApprovedBy()
        );
    }

    public record AttendanceDto(
            UUID id,
            UUID employeeId,
            String employeeName,
            String employeeCode,
            UUID departmentId,
            LocalDate workDate,
            AttendanceStatus status,
            BigDecimal workHours,
            String note,
            UUID approvedBy
    ) {
    }

    public record CreateAttendanceRequest(
            @NotNull(message = "Work date is required") LocalDate workDate,
            @NotNull(message = "Status is required") AttendanceStatus status,
            @DecimalMin("0.0") @DecimalMax("24.0") BigDecimal workHours,
            String note
    ) {
    }
}
