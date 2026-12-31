package com.company.app.sales.order;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

public interface SalesOrderRepository extends JpaRepository<SalesOrder, UUID> {

    List<SalesOrder> findAllByOrderByOrderDateDescCreatedAtDesc();

    List<SalesOrder> findByDepartmentIdOrderByOrderDateDescCreatedAtDesc(UUID departmentId);

    List<SalesOrder> findBySalesEmployeeIdOrderByOrderDateDescCreatedAtDesc(UUID salesEmployeeId);

    @Query("""
            SELECT COALESCE(SUM(o.totalAmount), 0)
            FROM SalesOrder o
            WHERE o.salesEmployeeId = :employeeId
              AND o.status = 'PAID'
              AND o.orderDate >= :startDate
              AND o.orderDate <= :endDate
            """)
    BigDecimal sumPaidRevenueByEmployeeAndDateRange(
            @Param("employeeId") UUID employeeId,
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate
    );
}
