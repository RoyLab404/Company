package com.company.app.security;

import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import org.aspectj.lang.ProceedingJoinPoint;
import org.aspectj.lang.annotation.Around;
import org.aspectj.lang.annotation.Aspect;
import org.springframework.core.annotation.Order;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionSynchronizationManager;

/**
 * Injects transaction-local PostgreSQL session settings (SET LOCAL equivalent via set_config)
 * before repository queries execute, enforcing Row-Level Security even if a service omits filtering.
 */
@Aspect
@Component
@Order(10)
public class RlsAspect {

    @PersistenceContext
    private EntityManager entityManager;

    @Around("@within(org.springframework.transaction.annotation.Transactional) || @annotation(org.springframework.transaction.annotation.Transactional)")
    public Object applyRlsContext(ProceedingJoinPoint joinPoint) throws Throwable {
        if (TransactionSynchronizationManager.isActualTransactionActive()) {
            Authentication auth = SecurityContextHolder.getContext().getAuthentication();
            if (auth != null && auth.getPrincipal() instanceof CurrentUser user) {
                setSessionVariables(
                        user.role().name(),
                        user.employeeId().toString(),
                        user.departmentId().toString()
                );
            } else {
                setSessionVariables("", "", "");
            }
        }
        return joinPoint.proceed();
    }

    private void setSessionVariables(String role, String employeeId, String departmentId) {
        entityManager.createNativeQuery(
                        "SELECT set_config('app.user_role', :role, true), "
                                + "set_config('app.employee_id', :empId, true), "
                                + "set_config('app.department_id', :deptId, true)")
                .setParameter("role", role)
                .setParameter("empId", employeeId)
                .setParameter("deptId", departmentId)
                .getSingleResult();
    }
}
