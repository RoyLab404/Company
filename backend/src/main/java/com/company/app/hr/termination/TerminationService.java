package com.company.app.hr.termination;

import com.company.app.common.BusinessRuleException;
import com.company.app.common.ResourceNotFoundException;
import com.company.app.hr.department.Department;
import com.company.app.hr.department.DepartmentRepository;
import com.company.app.hr.employee.Employee;
import com.company.app.hr.employee.EmployeeRepository;
import com.company.app.hr.employee.EmployeeStatus;
import com.company.app.security.CurrentUser;
import com.company.app.security.audit.AuditLogService;
import com.company.app.security.user.UserAccountRepository;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class TerminationService {

    private static final DateTimeFormatter CODE_FMT = DateTimeFormatter.ofPattern("yyyyMMdd");

    private final TerminationRequestRepository terminationRequestRepository;
    private final EmployeeRepository employeeRepository;
    private final DepartmentRepository departmentRepository;
    private final UserAccountRepository userAccountRepository;
    private final AuditLogService auditLogService;

    public TerminationService(
            TerminationRequestRepository terminationRequestRepository,
            EmployeeRepository employeeRepository,
            DepartmentRepository departmentRepository,
            UserAccountRepository userAccountRepository,
            AuditLogService auditLogService
    ) {
        this.terminationRequestRepository = terminationRequestRepository;
        this.employeeRepository = employeeRepository;
        this.departmentRepository = departmentRepository;
        this.userAccountRepository = userAccountRepository;
        this.auditLogService = auditLogService;
    }

    @Transactional(readOnly = true)
    public List<TerminationDto> list(CurrentUser currentUser) {
        List<TerminationRequest> rows;
        if (currentUser.isAdmin() || currentUser.isHr()) {
            rows = terminationRequestRepository.findAllByOrderByCreatedAtDesc();
        } else if (currentUser.isManager()) {
            rows = terminationRequestRepository.findByDepartmentIdOrderByCreatedAtDesc(currentUser.departmentId());
        } else {
            return List.of();
        }
        return toDtos(rows);
    }

    @Transactional
    public TerminationDto propose(CreateTerminationRequest request, CurrentUser currentUser) {
        Employee emp = employeeRepository.findById(request.employeeId())
                .orElseThrow(() -> new ResourceNotFoundException("Employee not found"));

        if (emp.getId().equals(currentUser.employeeId())) {
            throw new BusinessRuleException("Không thể lập đề xuất sa thải cho chính mình");
        }
        if (emp.getStatus() != EmployeeStatus.ACTIVE) {
            throw new BusinessRuleException("Nhân sự này đã ở trạng thái ngừng hoạt động");
        }
        if (terminationRequestRepository.existsByEmployeeIdAndStatusIn(
                emp.getId(), List.of(TerminationStatus.PENDING_APPROVAL, TerminationStatus.APPROVED))) {
            throw new BusinessRuleException("Đã tồn tại hồ sơ sa thải đang chờ xử lý cho nhân sự này");
        }

        TerminationRequest tr = new TerminationRequest();
        tr.setRequestCode(nextRequestCode());
        tr.setEmployeeId(emp.getId());
        tr.setDepartmentId(emp.getDepartmentId());
        tr.setRequestedBy(currentUser.employeeId());
        tr.setReason(request.reason().trim());
        tr.setEffectiveDate(request.effectiveDate() != null ? request.effectiveDate() : LocalDate.now());

        if (currentUser.isAdmin()) {
            tr.setStatus(TerminationStatus.APPROVED);
            tr.setApprovedBy(currentUser.employeeId());
            tr.setReviewNote("Giám đốc điều hành trực tiếp lập hồ sơ và phê duyệt chuyển HR thực thi");
        } else {
            tr.setStatus(TerminationStatus.PENDING_APPROVAL);
        }

        TerminationRequest saved = terminationRequestRepository.save(tr);
        auditLogService.recordAllowed(
                currentUser.isAdmin() ? "TERMINATION_APPROVED" : "TERMINATION_PROPOSED",
                "TerminationRequest",
                saved.getId().toString(),
                "Created termination dossier " + saved.getRequestCode() + " for " + emp.getEmployeeCode()
        );
        return toDto(saved);
    }

    @Transactional
    public TerminationDto approve(UUID id, ReviewTerminationRequest request, CurrentUser currentUser) {
        TerminationRequest tr = terminationRequestRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Termination request not found"));
        if (tr.getStatus() != TerminationStatus.PENDING_APPROVAL) {
            throw new BusinessRuleException("Chỉ có thể duyệt hồ sơ đang ở trạng thái PENDING_APPROVAL");
        }
        tr.setStatus(TerminationStatus.APPROVED);
        tr.setApprovedBy(currentUser.employeeId());
        if (request != null && request.reviewNote() != null && !request.reviewNote().isBlank()) {
            tr.setReviewNote(request.reviewNote().trim());
        }
        TerminationRequest saved = terminationRequestRepository.save(tr);
        auditLogService.recordAllowed(
                "TERMINATION_APPROVED",
                "TerminationRequest",
                saved.getId().toString(),
                "Approved termination dossier " + saved.getRequestCode()
        );
        return toDto(saved);
    }

    @Transactional
    public TerminationDto reject(UUID id, ReviewTerminationRequest request, CurrentUser currentUser) {
        TerminationRequest tr = terminationRequestRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Termination request not found"));
        if (tr.getStatus() != TerminationStatus.PENDING_APPROVAL) {
            throw new BusinessRuleException("Chỉ có thể từ chối hồ sơ đang ở trạng thái PENDING_APPROVAL");
        }
        tr.setStatus(TerminationStatus.REJECTED);
        tr.setApprovedBy(currentUser.employeeId());
        if (request != null && request.reviewNote() != null && !request.reviewNote().isBlank()) {
            tr.setReviewNote(request.reviewNote().trim());
        }
        TerminationRequest saved = terminationRequestRepository.save(tr);
        auditLogService.recordAllowed(
                "TERMINATION_REJECTED",
                "TerminationRequest",
                saved.getId().toString(),
                "Rejected termination dossier " + saved.getRequestCode()
        );
        return toDto(saved);
    }

    @Transactional
    public TerminationDto execute(UUID id, CurrentUser currentUser) {
        TerminationRequest tr = terminationRequestRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Termination request not found"));
        if (tr.getStatus() != TerminationStatus.APPROVED) {
            throw new BusinessRuleException("Chỉ có thể thực thi sa thải đối với hồ sơ đã được Giám đốc phê duyệt (APPROVED)");
        }
        if (tr.getEmployeeId().equals(currentUser.employeeId())) {
            throw new BusinessRuleException("Không thể tự thực thi sa thải chính tài khoản đang đăng nhập");
        }

        Employee emp = employeeRepository.findById(tr.getEmployeeId())
                .orElseThrow(() -> new ResourceNotFoundException("Employee not found"));

        tr.setStatus(TerminationStatus.EXECUTED);
        tr.setExecutedBy(currentUser.employeeId());
        tr.setExecutedAt(Instant.now());
        TerminationRequest saved = terminationRequestRepository.save(tr);

        emp.setStatus(EmployeeStatus.INACTIVE);
        employeeRepository.save(emp);

        userAccountRepository.findByEmployeeId(emp.getId()).ifPresent(account -> {
            account.setEnabled(false);
            userAccountRepository.save(account);
        });

        auditLogService.recordAllowed(
                "TERMINATION_EXECUTED",
                "TerminationRequest",
                saved.getId().toString(),
                "Executed termination " + saved.getRequestCode() + " and disabled account for " + emp.getEmployeeCode()
        );
        return toDto(saved);
    }

    private String nextRequestCode() {
        String datePart = LocalDate.now().format(CODE_FMT);
        String suffix = UUID.randomUUID().toString().substring(0, 4).toUpperCase();
        return "TRM-" + datePart + "-" + suffix;
    }

    private List<TerminationDto> toDtos(List<TerminationRequest> rows) {
        Map<UUID, Employee> empMap = employeeRepository.findAll().stream()
                .collect(Collectors.toMap(Employee::getId, Function.identity()));
        Map<UUID, Department> deptMap = departmentRepository.findAll().stream()
                .collect(Collectors.toMap(Department::getId, Function.identity()));
        return rows.stream().map(tr -> mapDto(tr, empMap, deptMap)).toList();
    }

    private TerminationDto toDto(TerminationRequest tr) {
        Map<UUID, Employee> empMap = employeeRepository.findAll().stream()
                .collect(Collectors.toMap(Employee::getId, Function.identity()));
        Map<UUID, Department> deptMap = departmentRepository.findAll().stream()
                .collect(Collectors.toMap(Department::getId, Function.identity()));
        return mapDto(tr, empMap, deptMap);
    }

    private TerminationDto mapDto(TerminationRequest tr, Map<UUID, Employee> empMap, Map<UUID, Department> deptMap) {
        Employee target = empMap.get(tr.getEmployeeId());
        Department dept = deptMap.get(tr.getDepartmentId());
        Employee requester = empMap.get(tr.getRequestedBy());
        Employee approver = tr.getApprovedBy() != null ? empMap.get(tr.getApprovedBy()) : null;
        Employee executor = tr.getExecutedBy() != null ? empMap.get(tr.getExecutedBy()) : null;
        return new TerminationDto(
                tr.getId(),
                tr.getRequestCode(),
                tr.getEmployeeId(),
                target != null ? target.getEmployeeCode() : "",
                target != null ? target.getFullName() : "",
                target != null ? target.getJobTitle() : "",
                tr.getDepartmentId(),
                dept != null ? dept.getName() : "",
                tr.getRequestedBy(),
                requester != null ? requester.getFullName() : "",
                tr.getApprovedBy(),
                approver != null ? approver.getFullName() : null,
                tr.getExecutedBy(),
                executor != null ? executor.getFullName() : null,
                tr.getReason(),
                tr.getEffectiveDate(),
                tr.getStatus(),
                tr.getReviewNote(),
                tr.getCreatedAt(),
                tr.getExecutedAt()
        );
    }

    public record TerminationDto(
            UUID id,
            String requestCode,
            UUID employeeId,
            String employeeCode,
            String employeeName,
            String jobTitle,
            UUID departmentId,
            String departmentName,
            UUID requestedBy,
            String requestedByName,
            UUID approvedBy,
            String approvedByName,
            UUID executedBy,
            String executedByName,
            String reason,
            LocalDate effectiveDate,
            TerminationStatus status,
            String reviewNote,
            Instant createdAt,
            Instant executedAt
    ) {
    }

    public record CreateTerminationRequest(
            @NotNull UUID employeeId,
            @NotBlank String reason,
            LocalDate effectiveDate
    ) {
    }

    public record ReviewTerminationRequest(
            String reviewNote
    ) {
    }
}
