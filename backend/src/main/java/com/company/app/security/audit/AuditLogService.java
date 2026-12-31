package com.company.app.security.audit;

import com.company.app.security.CurrentUser;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuditLogService {

    private final AuditLogRepository auditLogRepository;

    public AuditLogService(AuditLogRepository auditLogRepository) {
        this.auditLogRepository = auditLogRepository;
    }

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void recordDenied(String action, String endpoint, String httpMethod, String detail) {
        record(action, null, null, endpoint, httpMethod, "DENIED", detail);
    }

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void recordAllowed(String action, String resourceType, String resourceId, String detail) {
        record(action, resourceType, resourceId, null, null, "ALLOWED", detail);
    }

    @Transactional(readOnly = true)
    public Page<AuditLog> listLogs(String outcome, int page, int size) {
        PageRequest pageable = PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100));
        if (outcome != null && !outcome.isBlank()) {
            return auditLogRepository.findAllByOutcomeOrderByCreatedAtDesc(outcome.trim().toUpperCase(), pageable);
        }
        return auditLogRepository.findAllByOrderByCreatedAtDesc(pageable);
    }

    private void record(
            String action,
            String resourceType,
            String resourceId,
            String endpoint,
            String httpMethod,
            String outcome,
            String detail
    ) {
        AuditLog log = new AuditLog();
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.getPrincipal() instanceof CurrentUser user) {
            log.setActorUserId(user.userId());
            log.setActorUsername(user.username());
            log.setActorRole(user.role().name());
        }
        log.setAction(action);
        log.setResourceType(resourceType);
        log.setResourceId(resourceId);
        log.setEndpoint(endpoint);
        log.setHttpMethod(httpMethod);
        log.setOutcome(outcome);
        log.setDetail(detail);
        auditLogRepository.save(log);
    }
}
