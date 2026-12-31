package com.company.app.dashboard;

import com.company.app.hr.department.Department;
import com.company.app.hr.department.DepartmentRepository;
import com.company.app.hr.employee.Employee;
import com.company.app.hr.employee.EmployeeRepository;
import com.company.app.hr.employee.EmployeeStatus;
import com.company.app.hr.payroll.Payroll;
import com.company.app.hr.payroll.PayrollRepository;
import com.company.app.sales.order.OrderStatus;
import com.company.app.sales.order.SalesOrder;
import com.company.app.sales.order.SalesOrderRepository;
import com.company.app.sales.target.SalesTarget;
import com.company.app.sales.target.SalesTargetRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.YearMonth;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.TreeSet;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class DashboardService {

    private final SalesOrderRepository salesOrderRepository;
    private final SalesTargetRepository salesTargetRepository;
    private final EmployeeRepository employeeRepository;
    private final PayrollRepository payrollRepository;
    private final DepartmentRepository departmentRepository;

    public DashboardService(
            SalesOrderRepository salesOrderRepository,
            SalesTargetRepository salesTargetRepository,
            EmployeeRepository employeeRepository,
            PayrollRepository payrollRepository,
            DepartmentRepository departmentRepository
    ) {
        this.salesOrderRepository = salesOrderRepository;
        this.salesTargetRepository = salesTargetRepository;
        this.employeeRepository = employeeRepository;
        this.payrollRepository = payrollRepository;
        this.departmentRepository = departmentRepository;
    }

    /**
     * All underlying repository queries run inside a read-only transaction with RlsAspect active,
     * so each role automatically receives metrics scoped strictly to its authorized data.
     */
    @Transactional(readOnly = true)
    public DashboardDto getSummary(String periodMonthParam) {
        boolean allPeriods = "ALL".equalsIgnoreCase(periodMonthParam);
        String activePeriod = (periodMonthParam == null || periodMonthParam.isBlank())
                ? YearMonth.now().toString()
                : periodMonthParam.trim();

        List<SalesOrder> allOrders = salesOrderRepository.findAllByOrderByOrderDateDescCreatedAtDesc();
        List<SalesTarget> allTargets = salesTargetRepository.findAllByOrderByPeriodMonthDesc();
        List<Employee> employees = employeeRepository.findAllByOrderByEmployeeCodeAsc();
        List<Payroll> allPayrolls = payrollRepository.findAllByOrderByPeriodMonthDescCreatedAtDesc();
        Map<UUID, Department> deptMap = departmentRepository.findAll().stream()
                .collect(Collectors.toMap(Department::getId, Function.identity()));

        List<SalesOrder> periodOrders = allPeriods
                ? allOrders
                : allOrders.stream()
                        .filter(o -> YearMonth.from(o.getOrderDate()).toString().equals(activePeriod))
                        .toList();

        List<SalesTarget> periodTargets = allPeriods
                ? allTargets
                : allTargets.stream()
                        .filter(t -> t.getPeriodMonth().equals(activePeriod))
                        .toList();

        List<Payroll> periodPayrolls = allPeriods
                ? allPayrolls
                : allPayrolls.stream()
                        .filter(p -> p.getPeriodMonth().equals(activePeriod))
                        .toList();

        BigDecimal totalPaidRevenue = sumOrders(periodOrders, OrderStatus.PAID);
        BigDecimal pipelineConfirmedAmount = sumOrders(periodOrders, OrderStatus.CONFIRMED);
        BigDecimal totalTargetAmount = periodTargets.stream()
                .map(SalesTarget::getTargetAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        double targetAchievementPercent = percent(totalPaidRevenue, totalTargetAmount);
        long totalOrdersCount = periodOrders.size();
        long paidOrdersCount = periodOrders.stream().filter(o -> o.getStatus() == OrderStatus.PAID).count();
        long activeEmployeeCount = employees.stream().filter(e -> e.getStatus() == EmployeeStatus.ACTIVE).count();

        BigDecimal totalPayrollCost = periodPayrolls.stream()
                .map(Payroll::getNetSalary)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        if (totalPayrollCost.compareTo(BigDecimal.ZERO) == 0 && !allPeriods && activeEmployeeCount > 0) {
            totalPayrollCost = employees.stream()
                    .filter(e -> e.getStatus() == EmployeeStatus.ACTIVE)
                    .map(Employee::getBaseSalary)
                    .reduce(BigDecimal.ZERO, BigDecimal::add);
        }

        BigDecimal revenuePerEmployee = activeEmployeeCount > 0
                ? totalPaidRevenue.divide(BigDecimal.valueOf(activeEmployeeCount), 2, RoundingMode.HALF_UP)
                : BigDecimal.ZERO;
        double payrollToRevenuePercent = percent(totalPayrollCost, totalPaidRevenue);

        List<DashboardDto.MonthlyTrendPoint> monthlyTrend = buildMonthlyTrend(allOrders, allTargets, allPayrolls);
        List<DashboardDto.DepartmentSummary> departmentPerformance = buildDepartmentPerformance(
                employees, periodOrders, periodTargets, deptMap);
        List<DashboardDto.PerformerSummary> topPerformers = buildTopPerformers(
                employees, periodOrders, periodTargets, deptMap);
        List<DashboardDto.OrderStatusSummary> statusBreakdown = buildStatusBreakdown(periodOrders);

        return new DashboardDto(
                allPeriods ? "ALL" : activePeriod,
                totalPaidRevenue,
                pipelineConfirmedAmount,
                totalTargetAmount,
                targetAchievementPercent,
                totalOrdersCount,
                paidOrdersCount,
                activeEmployeeCount,
                totalPayrollCost,
                revenuePerEmployee,
                payrollToRevenuePercent,
                monthlyTrend,
                departmentPerformance,
                topPerformers,
                statusBreakdown
        );
    }

    private List<DashboardDto.MonthlyTrendPoint> buildMonthlyTrend(
            List<SalesOrder> orders,
            List<SalesTarget> targets,
            List<Payroll> payrolls
    ) {
        Set<String> months = new TreeSet<>();
        orders.forEach(o -> months.add(YearMonth.from(o.getOrderDate()).toString()));
        targets.forEach(t -> months.add(t.getPeriodMonth()));
        payrolls.forEach(p -> months.add(p.getPeriodMonth()));

        return months.stream().map(month -> {
            BigDecimal rev = orders.stream()
                    .filter(o -> o.getStatus() == OrderStatus.PAID)
                    .filter(o -> YearMonth.from(o.getOrderDate()).toString().equals(month))
                    .map(SalesOrder::getTotalAmount)
                    .reduce(BigDecimal.ZERO, BigDecimal::add);
            BigDecimal pay = payrolls.stream()
                    .filter(p -> p.getPeriodMonth().equals(month))
                    .map(Payroll::getNetSalary)
                    .reduce(BigDecimal.ZERO, BigDecimal::add);
            BigDecimal tgt = targets.stream()
                    .filter(t -> t.getPeriodMonth().equals(month))
                    .map(SalesTarget::getTargetAmount)
                    .reduce(BigDecimal.ZERO, BigDecimal::add);
            return new DashboardDto.MonthlyTrendPoint(month, rev, pay, tgt);
        }).toList();
    }

    private List<DashboardDto.DepartmentSummary> buildDepartmentPerformance(
            List<Employee> employees,
            List<SalesOrder> periodOrders,
            List<SalesTarget> periodTargets,
            Map<UUID, Department> deptMap
    ) {
        Set<UUID> visibleDeptIds = employees.stream().map(Employee::getDepartmentId).collect(Collectors.toSet());
        return visibleDeptIds.stream()
                .map(deptId -> {
                    Department dept = deptMap.get(deptId);
                    BigDecimal rev = periodOrders.stream()
                            .filter(o -> o.getStatus() == OrderStatus.PAID && o.getDepartmentId().equals(deptId))
                            .map(SalesOrder::getTotalAmount)
                            .reduce(BigDecimal.ZERO, BigDecimal::add);
                    BigDecimal tgt = periodTargets.stream()
                            .filter(t -> t.getDepartmentId().equals(deptId))
                            .map(SalesTarget::getTargetAmount)
                            .reduce(BigDecimal.ZERO, BigDecimal::add);
                    long count = employees.stream()
                            .filter(e -> e.getStatus() == EmployeeStatus.ACTIVE && e.getDepartmentId().equals(deptId))
                            .count();
                    return new DashboardDto.DepartmentSummary(
                            dept != null ? dept.getCode() : deptId.toString(),
                            dept != null ? dept.getName() : "Unknown",
                            rev,
                            tgt,
                            count
                    );
                })
                .sorted(Comparator.comparing(DashboardDto.DepartmentSummary::revenue).reversed())
                .toList();
    }

    private List<DashboardDto.PerformerSummary> buildTopPerformers(
            List<Employee> employees,
            List<SalesOrder> periodOrders,
            List<SalesTarget> periodTargets,
            Map<UUID, Department> deptMap
    ) {
        return employees.stream()
                .filter(e -> e.getStatus() == EmployeeStatus.ACTIVE)
                .map(emp -> {
                    BigDecimal rev = periodOrders.stream()
                            .filter(o -> o.getStatus() == OrderStatus.PAID && o.getSalesEmployeeId().equals(emp.getId()))
                            .map(SalesOrder::getTotalAmount)
                            .reduce(BigDecimal.ZERO, BigDecimal::add);
                    BigDecimal tgt = periodTargets.stream()
                            .filter(t -> t.getEmployeeId().equals(emp.getId()))
                            .map(SalesTarget::getTargetAmount)
                            .reduce(BigDecimal.ZERO, BigDecimal::add);
                    Department dept = deptMap.get(emp.getDepartmentId());
                    return new DashboardDto.PerformerSummary(
                            emp.getEmployeeCode(),
                            emp.getFullName(),
                            dept != null ? dept.getName() : "",
                            rev,
                            tgt,
                            percent(rev, tgt)
                    );
                })
                .filter(p -> p.revenue().compareTo(BigDecimal.ZERO) > 0 || p.targetAmount().compareTo(BigDecimal.ZERO) > 0)
                .sorted(Comparator.comparing(DashboardDto.PerformerSummary::revenue).reversed())
                .toList();
    }

    private List<DashboardDto.OrderStatusSummary> buildStatusBreakdown(List<SalesOrder> periodOrders) {
        return List.of(OrderStatus.values()).stream().map(status -> {
            List<SalesOrder> matched = periodOrders.stream().filter(o -> o.getStatus() == status).toList();
            BigDecimal amount = matched.stream().map(SalesOrder::getTotalAmount).reduce(BigDecimal.ZERO, BigDecimal::add);
            return new DashboardDto.OrderStatusSummary(status.name(), matched.size(), amount);
        }).toList();
    }

    private BigDecimal sumOrders(List<SalesOrder> orders, OrderStatus status) {
        return orders.stream()
                .filter(o -> o.getStatus() == status)
                .map(SalesOrder::getTotalAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    private double percent(BigDecimal numerator, BigDecimal denominator) {
        if (denominator == null || denominator.compareTo(BigDecimal.ZERO) <= 0) {
            return 0.0;
        }
        return numerator.multiply(BigDecimal.valueOf(100))
                .divide(denominator, 2, RoundingMode.HALF_UP)
                .doubleValue();
    }
}
