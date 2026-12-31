package com.company.app.security;

import com.company.app.hr.attendance.AttendanceRepository;
import com.company.app.hr.employee.EmployeeRepository;
import com.company.app.hr.payroll.PayrollRepository;
import com.company.app.sales.customer.CustomerRepository;
import com.company.app.sales.order.SalesOrderRepository;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

/**
 * Object-level authorization guard referenced by @PreAuthorize expressions
 * to block BOLA/IDOR at the application boundary before service execution.
 */
@Component("accessGuard")
public class AccessGuard {

    private final EmployeeRepository employeeRepository;
    private final CustomerRepository customerRepository;
    private final SalesOrderRepository salesOrderRepository;
    private final PayrollRepository payrollRepository;
    private final AttendanceRepository attendanceRepository;

    public AccessGuard(
            EmployeeRepository employeeRepository,
            CustomerRepository customerRepository,
            SalesOrderRepository salesOrderRepository,
            PayrollRepository payrollRepository,
            AttendanceRepository attendanceRepository
    ) {
        this.employeeRepository = employeeRepository;
        this.customerRepository = customerRepository;
        this.salesOrderRepository = salesOrderRepository;
        this.payrollRepository = payrollRepository;
        this.attendanceRepository = attendanceRepository;
    }

    public CurrentUser currentUser(Authentication authentication) {
        if (authentication != null && authentication.getPrincipal() instanceof CurrentUser user) {
            return user;
        }
        return null;
    }

    public boolean isAdmin(Authentication authentication) {
        CurrentUser user = currentUser(authentication);
        return user != null && user.isAdmin();
    }

    public boolean isManagerOrAdmin(Authentication authentication) {
        CurrentUser user = currentUser(authentication);
        return user != null && (user.isAdmin() || user.isManager());
    }

    public boolean isHrOrAdmin(Authentication authentication) {
        CurrentUser user = currentUser(authentication);
        return user != null && (user.isAdmin() || user.isHr());
    }

    @Transactional(readOnly = true)
    public boolean canAccessEmployee(UUID employeeId, Authentication authentication) {
        CurrentUser user = currentUser(authentication);
        if (user == null || employeeId == null) {
            return false;
        }
        if (user.isAdmin() || user.isHr()) {
            return true;
        }
        if (user.isStaff()) {
            return employeeId.equals(user.employeeId());
        }
        return employeeRepository.findById(employeeId)
                .map(emp -> emp.getDepartmentId().equals(user.departmentId()))
                .orElse(false);
    }

    @Transactional(readOnly = true)
    public boolean canAccessCustomer(UUID customerId, Authentication authentication) {
        CurrentUser user = currentUser(authentication);
        if (user == null || customerId == null || user.isHr()) {
            return false;
        }
        if (user.isAdmin()) {
            return true;
        }
        return customerRepository.findById(customerId)
                .map(c -> user.isManager()
                        ? c.getDepartmentId().equals(user.departmentId())
                        : c.getOwnerEmployeeId().equals(user.employeeId()))
                .orElse(false);
    }

    @Transactional(readOnly = true)
    public boolean canAccessOrder(UUID orderId, Authentication authentication) {
        CurrentUser user = currentUser(authentication);
        if (user == null || orderId == null || user.isHr()) {
            return false;
        }
        if (user.isAdmin()) {
            return true;
        }
        return salesOrderRepository.findById(orderId)
                .map(o -> user.isManager()
                        ? o.getDepartmentId().equals(user.departmentId())
                        : o.getSalesEmployeeId().equals(user.employeeId()))
                .orElse(false);
    }

    @Transactional(readOnly = true)
    public boolean canAccessPayroll(UUID payrollId, Authentication authentication) {
        CurrentUser user = currentUser(authentication);
        if (user == null || payrollId == null) {
            return false;
        }
        if (user.isAdmin() || user.isHr()) {
            return true;
        }
        return payrollRepository.findById(payrollId)
                .map(p -> p.getEmployeeId().equals(user.employeeId()))
                .orElse(false);
    }

    @Transactional(readOnly = true)
    public boolean canManageAttendance(UUID attendanceId, Authentication authentication) {
        CurrentUser user = currentUser(authentication);
        if (user == null || attendanceId == null || user.isStaff()) {
            return false;
        }
        if (user.isAdmin() || user.isHr()) {
            return true;
        }
        return attendanceRepository.findById(attendanceId)
                .map(a -> a.getDepartmentId().equals(user.departmentId()))
                .orElse(false);
    }

    @Transactional(readOnly = true)
    public boolean canManageTarget(UUID targetEmployeeId, Authentication authentication) {
        CurrentUser user = currentUser(authentication);
        if (user == null || targetEmployeeId == null || user.isStaff() || user.isHr()) {
            return false;
        }
        if (user.isAdmin()) {
            return true;
        }
        return employeeRepository.findById(targetEmployeeId)
                .map(emp -> emp.getDepartmentId().equals(user.departmentId()))
                .orElse(false);
    }

    @Transactional(readOnly = true)
    public boolean canProposeTermination(UUID targetEmployeeId, Authentication authentication) {
        CurrentUser user = currentUser(authentication);
        if (user == null || targetEmployeeId == null || user.isStaff() || user.isHr()) {
            return false;
        }
        if (user.isAdmin()) {
            return true;
        }
        return employeeRepository.findById(targetEmployeeId)
                .map(emp -> emp.getDepartmentId().equals(user.departmentId()))
                .orElse(false);
    }
}
