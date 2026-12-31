package com.company.app.dashboard;

import java.math.BigDecimal;
import java.util.List;

public record DashboardDto(
        String periodMonth,
        BigDecimal totalPaidRevenue,
        BigDecimal pipelineConfirmedAmount,
        BigDecimal totalTargetAmount,
        double targetAchievementPercent,
        long totalOrdersCount,
        long paidOrdersCount,
        long activeEmployeeCount,
        BigDecimal totalPayrollCost,
        BigDecimal revenuePerEmployee,
        double payrollToRevenuePercent,
        List<MonthlyTrendPoint> monthlyTrend,
        List<DepartmentSummary> departmentPerformance,
        List<PerformerSummary> topPerformers,
        List<OrderStatusSummary> orderStatusBreakdown
) {
    public record MonthlyTrendPoint(
            String periodMonth,
            BigDecimal revenue,
            BigDecimal payrollCost,
            BigDecimal targetAmount
    ) {
    }

    public record DepartmentSummary(
            String departmentCode,
            String departmentName,
            BigDecimal revenue,
            BigDecimal targetAmount,
            long employeeCount
    ) {
    }

    public record PerformerSummary(
            String employeeCode,
            String employeeName,
            String departmentName,
            BigDecimal revenue,
            BigDecimal targetAmount,
            double achievementPercent
    ) {
    }

    public record OrderStatusSummary(
            String status,
            long count,
            BigDecimal amount
    ) {
    }
}
