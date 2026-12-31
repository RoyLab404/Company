package com.company.app.sales.target;

import com.company.app.common.ResourceNotFoundException;
import com.company.app.hr.department.Department;
import com.company.app.hr.department.DepartmentRepository;
import com.company.app.hr.employee.Employee;
import com.company.app.hr.employee.EmployeeRepository;
import com.company.app.sales.order.SalesOrderRepository;
import com.company.app.security.CurrentUser;
import com.company.app.security.audit.AuditLogService;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.YearMonth;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class SalesTargetService {

    private final SalesTargetRepository salesTargetRepository;
    private final EmployeeRepository employeeRepository;
    private final DepartmentRepository departmentRepository;
    private final SalesOrderRepository salesOrderRepository;
    private final AuditLogService auditLogService;

    public SalesTargetService(
            SalesTargetRepository salesTargetRepository,
            EmployeeRepository employeeRepository,
            DepartmentRepository departmentRepository,
            SalesOrderRepository salesOrderRepository,
            AuditLogService auditLogService
    ) {
        this.salesTargetRepository = salesTargetRepository;
        this.employeeRepository = employeeRepository;
        this.departmentRepository = departmentRepository;
        this.salesOrderRepository = salesOrderRepository;
        this.auditLogService = auditLogService;
    }

    @Transactional(readOnly = true)
    public List<SalesTargetDto> list(String periodMonth, CurrentUser currentUser) {
        List<SalesTarget> targets = (periodMonth != null && !periodMonth.isBlank())
                ? salesTargetRepository.findByPeriodMonthOrderByTargetAmountDesc(periodMonth.trim())
                : salesTargetRepository.findAllByOrderByPeriodMonthDesc();

        Map<UUID, Employee> empMap = employeeRepository.findAll().stream()
                .collect(Collectors.toMap(Employee::getId, Function.identity()));
        Map<UUID, Department> deptMap = departmentRepository.findAll().stream()
                .collect(Collectors.toMap(Department::getId, Function.identity()));

        return targets.stream()
                .filter(t -> currentUser.isAdmin()
                        || currentUser.isHr()
                        || (currentUser.isManager() && t.getDepartmentId().equals(currentUser.departmentId()))
                        || t.getEmployeeId().equals(currentUser.employeeId()))
                .map(t -> toDto(t, empMap.get(t.getEmployeeId()), deptMap.get(t.getDepartmentId())))
                .toList();
    }

    @Transactional
    public SalesTargetDto upsert(UpsertTargetRequest request) {
        Employee emp = employeeRepository.findById(request.employeeId())
                .orElseThrow(() -> new ResourceNotFoundException("Employee not found"));
        YearMonth ym = YearMonth.parse(request.periodMonth().trim());

        SalesTarget target = salesTargetRepository.findByEmployeeIdAndPeriodMonth(emp.getId(), ym.toString())
                .orElseGet(SalesTarget::new);
        target.setEmployeeId(emp.getId());
        target.setDepartmentId(emp.getDepartmentId());
        target.setPeriodMonth(ym.toString());
        target.setTargetAmount(request.targetAmount());

        SalesTarget saved = salesTargetRepository.save(target);
        auditLogService.recordAllowed("TARGET_UPSERTED", "SalesTarget", saved.getId().toString(),
                "Set target " + saved.getTargetAmount() + " for " + emp.getEmployeeCode() + " in " + ym);

        Department dept = departmentRepository.findById(saved.getDepartmentId()).orElse(null);
        return toDto(saved, emp, dept);
    }

    private SalesTargetDto toDto(SalesTarget t, Employee emp, Department dept) {
        YearMonth ym = YearMonth.parse(t.getPeriodMonth());
        BigDecimal achieved = salesOrderRepository.sumPaidRevenueByEmployeeAndDateRange(
                t.getEmployeeId(), ym.atDay(1), ym.atEndOfMonth());
        double percent = t.getTargetAmount().compareTo(BigDecimal.ZERO) > 0
                ? achieved.multiply(BigDecimal.valueOf(100))
                        .divide(t.getTargetAmount(), 2, RoundingMode.HALF_UP)
                        .doubleValue()
                : 0.0;

        return new SalesTargetDto(
                t.getId(),
                t.getEmployeeId(),
                emp != null ? emp.getEmployeeCode() : null,
                emp != null ? emp.getFullName() : null,
                t.getDepartmentId(),
                dept != null ? dept.getName() : null,
                t.getPeriodMonth(),
                t.getTargetAmount(),
                achieved,
                percent
        );
    }

    public record SalesTargetDto(
            UUID id,
            UUID employeeId,
            String employeeCode,
            String employeeName,
            UUID departmentId,
            String departmentName,
            String periodMonth,
            BigDecimal targetAmount,
            BigDecimal achievedAmount,
            double achievementPercent
    ) {
    }

    public record UpsertTargetRequest(
            @NotNull(message = "Employee ID is required") UUID employeeId,
            @NotBlank(message = "periodMonth is required")
            @Pattern(regexp = "\\d{4}-\\d{2}", message = "periodMonth must be YYYY-MM")
            String periodMonth,
            @NotNull(message = "Target amount is required") @DecimalMin("1.0") BigDecimal targetAmount
    ) {
    }
}
