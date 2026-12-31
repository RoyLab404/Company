package com.company.app.security;

import com.company.app.hr.payroll.PayrollRepository;
import com.company.app.sales.customer.CustomerRepository;
import com.company.app.sales.order.SalesOrderRepository;
import com.company.app.security.audit.AuditLogRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class BolaSecurityIntegrationTest {

    private static final Pattern TOKEN_PATTERN = Pattern.compile("\"token\"\\s*:\\s*\"([^\"]+)\"");
    private static final Pattern ID_PATTERN = Pattern.compile("\"id\"\\s*:\\s*\"([0-9a-fA-F-]+)\"");

    // Seed UUIDs from V3__seed_data.sql
    private static final String EMP_STAFF_A1 = "01940000-0001-7000-8000-000000000004";
    private static final String EMP_STAFF_A2 = "01940000-0001-7000-8000-000000000005";
    private static final String EMP_STAFF_B1 = "01940000-0001-7000-8000-000000000006";
    private static final String DEPT_SALES_A = "01940000-0000-7000-8000-000000000002";

    private static final String CUST_STAFF_A1 = "01940000-0003-7000-8000-000000000001";
    private static final String CUST_STAFF_B1 = "01940000-0003-7000-8000-000000000003";

    private static final String ORDER_STAFF_A1 = "01940000-0005-7000-8000-000000000001";
    private static final String ORDER_STAFF_A2_CONFIRMED = "01940000-0005-7000-8000-000000000006";
    private static final String ORDER_STAFF_B1 = "01940000-0005-7000-8000-000000000004";

    private static final String PAYROLL_STAFF_A1 = "01940000-0007-7000-8000-000000000001";
    private static final String PAYROLL_STAFF_A2 = "01940000-0007-7000-8000-000000000002";
    private static final String PAYROLL_STAFF_B1 = "01940000-0007-7000-8000-000000000003";

    private static final String ATTENDANCE_STAFF_A2 = "01940000-0006-7000-8000-000000000002";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private AuditLogRepository auditLogRepository;

    @Test
    void crossUserAndCrossDepartmentBolaAttemptsAreBlockedAndAudited() throws Exception {
        String staffA1Token = login("staff_a1");
        String managerAToken = login("manager_a");
        String adminToken = login("admin");

        long deniedBefore = auditLogRepository.findAll().stream()
                .filter(l -> "DENIED".equals(l.getOutcome()))
                .count();

        // 1. STAFF_A1 reading STAFF_A2's payroll & PDF payslip (same dept, different user) -> 403
        mockMvc.perform(get("/api/hr/payrolls/" + PAYROLL_STAFF_A2)
                        .header("Authorization", "Bearer " + staffA1Token))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/hr/payrolls/" + PAYROLL_STAFF_A2 + "/payslip")
                        .header("Authorization", "Bearer " + staffA1Token))
                .andExpect(status().isForbidden());

        // 2. STAFF_A1 reading STAFF_B1's payroll & order & employee profile (cross dept) -> 403
        mockMvc.perform(get("/api/hr/payrolls/" + PAYROLL_STAFF_B1)
                        .header("Authorization", "Bearer " + staffA1Token))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/sales/orders/" + ORDER_STAFF_B1)
                        .header("Authorization", "Bearer " + staffA1Token))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/hr/employees/" + EMP_STAFF_B1)
                        .header("Authorization", "Bearer " + staffA1Token))
                .andExpect(status().isForbidden());

        // 3. Cross-resource BOLA: STAFF_A1 creating an order for STAFF_B1's customer -> 403
        mockMvc.perform(post("/api/sales/orders")
                        .header("Authorization", "Bearer " + staffA1Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"customerId\":\"" + CUST_STAFF_B1 + "\",\"totalAmount\":5000000}"))
                .andExpect(status().isForbidden());

        // 4. STAFF_A1 trying to approve leave or mark order PAID -> 403
        mockMvc.perform(patch("/api/hr/attendances/" + ATTENDANCE_STAFF_A2 + "/approve")
                        .header("Authorization", "Bearer " + staffA1Token))
                .andExpect(status().isForbidden());

        // 5. MANAGER_A trying cross-department BOLA on SALES_B -> 403
        mockMvc.perform(get("/api/sales/orders/" + ORDER_STAFF_B1)
                        .header("Authorization", "Bearer " + managerAToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/hr/payrolls/" + PAYROLL_STAFF_B1)
                        .header("Authorization", "Bearer " + managerAToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/sales/customers/" + CUST_STAFF_B1)
                        .header("Authorization", "Bearer " + managerAToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(put("/api/sales/targets")
                        .header("Authorization", "Bearer " + managerAToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"employeeId\":\"" + EMP_STAFF_B1 + "\",\"periodMonth\":\"2026-12\",\"targetAmount\":200000000}"))
                .andExpect(status().isForbidden());

        // Verify all denied attempts were persisted to audit_logs
        long deniedAfter = auditLogRepository.findAll().stream()
                .filter(l -> "DENIED".equals(l.getOutcome()))
                .count();
        assertThat(deniedAfter).isGreaterThanOrEqualTo(deniedBefore + 10);

        // 6. Legitimate scoped access succeeds (including PDF payslip & Excel export)
        mockMvc.perform(get("/api/hr/payrolls/" + PAYROLL_STAFF_A1)
                        .header("Authorization", "Bearer " + staffA1Token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.employeeCode").value("EMP-004"));

        mockMvc.perform(get("/api/hr/payrolls/" + PAYROLL_STAFF_A1 + "/payslip")
                        .header("Authorization", "Bearer " + staffA1Token))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/sales/orders/export")
                        .header("Authorization", "Bearer " + staffA1Token))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/sales/orders/" + ORDER_STAFF_A1)
                        .header("Authorization", "Bearer " + staffA1Token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.orderCode").value("ORD-202611-001"));

        mockMvc.perform(get("/api/sales/orders/" + ORDER_STAFF_A2_CONFIRMED)
                        .header("Authorization", "Bearer " + managerAToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.orderCode").value("ORD-202612-002"));

        // 7. Create multi-item order from Product catalog (server computes total 45M + 25M = 70M)
        mockMvc.perform(post("/api/sales/orders")
                        .header("Authorization", "Bearer " + staffA1Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"customerId\":\"" + CUST_STAFF_A1 + "\",\"orderDate\":\"2026-12-20\",\"items\":[{\"productId\":\"01940000-0020-7000-8000-000000000004\",\"quantity\":1},{\"productId\":\"01940000-0020-7000-8000-000000000006\",\"quantity\":1}]}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalAmount").value(70000000.0))
                .andExpect(jsonPath("$.data.items.length()").value(2));

        // 8. Create order by STAFF_A1 for own customer -> 200, then verify STAFF_A1 cannot mark it PAID -> 403
        MvcResult createdOrderRes = mockMvc.perform(post("/api/sales/orders")
                        .header("Authorization", "Bearer " + staffA1Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"customerId\":\"" + CUST_STAFF_A1 + "\",\"totalAmount\":10000000,\"orderDate\":\"2026-12-20\",\"note\":\"Test order\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("DRAFT"))
                .andReturn();

        Matcher idMatcher = ID_PATTERN.matcher(createdOrderRes.getResponse().getContentAsString());
        assertThat(idMatcher.find()).isTrue();
        UUID createdOrderId = UUID.fromString(idMatcher.group(1));

        mockMvc.perform(patch("/api/sales/orders/" + createdOrderId + "/status")
                        .header("Authorization", "Bearer " + staffA1Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"CONFIRMED\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("CONFIRMED"));

        mockMvc.perform(patch("/api/sales/orders/" + createdOrderId + "/status")
                        .header("Authorization", "Bearer " + staffA1Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"PAID\"}"))
                .andExpect(status().isForbidden());

        // Mark temporary order created during test as CANCELLED
        mockMvc.perform(patch("/api/sales/orders/" + createdOrderId + "/status")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"CANCELLED\"}"))
                .andExpect(status().isOk());
    }

    @Test
    void dashboardAndPayrollLinkSalesCommissionAndRespectRoleScope() throws Exception {
        String staffA1Token = login("staff_a1");
        String managerAToken = login("manager_a");
        String adminToken = login("admin");

        // STAFF_A1 dashboard only counts STAFF_A1's 2026-12 PAID revenue (120,000,000)
        mockMvc.perform(get("/api/dashboard/summary?periodMonth=2026-12")
                        .header("Authorization", "Bearer " + staffA1Token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalPaidRevenue").value(120000000))
                .andExpect(jsonPath("$.data.activeEmployeeCount").value(1));

        // MANAGER_A dashboard counts SALES_A 2026-12 PAID revenue (120,000,000) + 3 SALES_A employees
        mockMvc.perform(get("/api/dashboard/summary?periodMonth=2026-12")
                        .header("Authorization", "Bearer " + managerAToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalPaidRevenue").value(120000000))
                .andExpect(jsonPath("$.data.activeEmployeeCount").value(3));

        // ADMIN dashboard counts all departments 2026-12 PAID revenue (120M + 140M = 260M) + 7 employees
        mockMvc.perform(get("/api/dashboard/summary?periodMonth=2026-12")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalPaidRevenue").value(260000000))
                .andExpect(jsonPath("$.data.activeEmployeeCount").value(7));

        // ADMIN generates payroll for 2026-12 -> STAFF_A1 gets:
        // base 14M + commission 6M - insurance 1.47M - PIT 503k = 18,027,000
        mockMvc.perform(post("/api/hr/payrolls/generate")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"periodMonth\":\"2026-12\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[?(@.employeeCode=='EMP-004')].salesRevenue").value(120000000.0))
                .andExpect(jsonPath("$.data[?(@.employeeCode=='EMP-004')].commissionAmount").value(6000000.0))
                .andExpect(jsonPath("$.data[?(@.employeeCode=='EMP-004')].insuranceDeduction").value(1470000.0))
                .andExpect(jsonPath("$.data[?(@.employeeCode=='EMP-004')].taxDeduction").value(503000.0))
                .andExpect(jsonPath("$.data[?(@.employeeCode=='EMP-004')].netSalary").value(18027000.0));
        // 9. Public storefront endpoints allow anonymous catalog & quote submission, while internal inquiry list blocks STAFF -> 403
        mockMvc.perform(get("/api/public/products"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.length()").value(6));

        mockMvc.perform(get("/api/sales/inquiries")
                        .header("Authorization", "Bearer " + staffA1Token))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/sales/inquiries")
                        .header("Authorization", "Bearer " + managerAToken))
                .andExpect(status().isOk());
    }

    @Test
    void hrRoleBoundariesManagerPayrollRestrictionAndTerminationWorkflowWork() throws Exception {
        String hrToken = login("hr_manager");
        String managerAToken = login("manager_a");
        String managerBToken = login("manager_b");
        String staffA1Token = login("staff_a1");
        String adminToken = login("admin");

        // 1. MANAGER_A cannot inspect subordinate STAFF_A1's payroll or PDF payslip (403)
        mockMvc.perform(get("/api/hr/payrolls/" + PAYROLL_STAFF_A1)
                        .header("Authorization", "Bearer " + managerAToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/hr/payrolls/" + PAYROLL_STAFF_A1 + "/payslip")
                        .header("Authorization", "Bearer " + managerAToken))
                .andExpect(status().isForbidden());

        // 2. HR can view all employees, payrolls, and download any employee payslip, plus generate payroll
        mockMvc.perform(get("/api/hr/employees")
                        .header("Authorization", "Bearer " + hrToken))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/hr/payrolls/" + PAYROLL_STAFF_B1)
                        .header("Authorization", "Bearer " + hrToken))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/hr/payrolls/" + PAYROLL_STAFF_B1 + "/payslip")
                        .header("Authorization", "Bearer " + hrToken))
                .andExpect(status().isOk());
        mockMvc.perform(post("/api/hr/payrolls/generate")
                        .header("Authorization", "Bearer " + hrToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"periodMonth\":\"2026-12\"}"))
                .andExpect(status().isOk());

        // 3. HR is strictly blocked from Sales Orders, Customers, Products, Inquiries, Targets writes, and Audit Logs
        mockMvc.perform(get("/api/sales/orders")
                        .header("Authorization", "Bearer " + hrToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/sales/customers")
                        .header("Authorization", "Bearer " + hrToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/sales/products")
                        .header("Authorization", "Bearer " + hrToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/sales/inquiries")
                        .header("Authorization", "Bearer " + hrToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/audit-logs")
                        .header("Authorization", "Bearer " + hrToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(put("/api/sales/targets")
                        .header("Authorization", "Bearer " + hrToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"employeeId\":\"" + EMP_STAFF_A1 + "\",\"periodMonth\":\"2026-12\",\"targetAmount\":200000000}"))
                .andExpect(status().isForbidden());

        // 4. HR cannot create ADMIN account or directly deactivate employee bypassing termination approval
        String tag = UUID.randomUUID().toString().substring(0, 6).toUpperCase();
        mockMvc.perform(post("/api/hr/employees")
                        .header("Authorization", "Bearer " + hrToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"employeeCode\":\"ADM-" + tag + "\",\"fullName\":\"Invalid Admin\",\"email\":\"bad." + tag + "@company.local\",\"jobTitle\":\"Fake\",\"departmentId\":\"" + DEPT_SALES_A + "\",\"baseSalary\":10000000,\"commissionRate\":0,\"username\":\"bad_" + tag + "\",\"password\":\"Password@123\",\"role\":\"ADMIN\"}"))
                .andExpect(status().isBadRequest());

        mockMvc.perform(patch("/api/hr/employees/" + EMP_STAFF_A2)
                        .header("Authorization", "Bearer " + hrToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"INACTIVE\"}"))
                .andExpect(status().isBadRequest());

        // 5. Full multi-step termination workflow: create test employee -> MANAGER_A proposes -> ADMIN approves -> HR executes
        String testUsername = "term_" + tag.toLowerCase();
        MvcResult empRes = mockMvc.perform(post("/api/hr/employees")
                        .header("Authorization", "Bearer " + hrToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"employeeCode\":\"TRM-" + tag + "\",\"fullName\":\"Nhân Sự Thử Nghiệm\",\"email\":\"term." + tag.toLowerCase() + "@company.local\",\"jobTitle\":\"Sales\",\"departmentId\":\"" + DEPT_SALES_A + "\",\"baseSalary\":12000000,\"commissionRate\":0.05,\"username\":\"" + testUsername + "\",\"password\":\"Password@123\",\"role\":\"STAFF\"}"))
                .andExpect(status().isOk())
                .andReturn();
        Matcher empMatcher = ID_PATTERN.matcher(empRes.getResponse().getContentAsString());
        assertThat(empMatcher.find()).isTrue();
        String testEmpId = empMatcher.group(1);

        // Cross-dept manager, HR, and STAFF cannot propose termination for SALES_A employee
        mockMvc.perform(post("/api/hr/terminations")
                        .header("Authorization", "Bearer " + managerBToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"employeeId\":\"" + testEmpId + "\",\"reason\":\"Cross dept test\"}"))
                .andExpect(status().isForbidden());
        mockMvc.perform(post("/api/hr/terminations")
                        .header("Authorization", "Bearer " + hrToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"employeeId\":\"" + testEmpId + "\",\"reason\":\"HR cannot propose\"}"))
                .andExpect(status().isForbidden());
        mockMvc.perform(post("/api/hr/terminations")
                        .header("Authorization", "Bearer " + staffA1Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"employeeId\":\"" + testEmpId + "\",\"reason\":\"Staff cannot propose\"}"))
                .andExpect(status().isForbidden());

        // MANAGER_A proposes -> PENDING_APPROVAL
        MvcResult propRes = mockMvc.perform(post("/api/hr/terminations")
                        .header("Authorization", "Bearer " + managerAToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"employeeId\":\"" + testEmpId + "\",\"reason\":\"Không đạt KPI thử việc\",\"effectiveDate\":\"2026-12-31\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("PENDING_APPROVAL"))
                .andReturn();
        Matcher propMatcher = ID_PATTERN.matcher(propRes.getResponse().getContentAsString());
        assertThat(propMatcher.find()).isTrue();
        String termId = propMatcher.group(1);

        // HR cannot execute before ADMIN approval (400) and cannot approve (403)
        mockMvc.perform(patch("/api/hr/terminations/" + termId + "/execute")
                        .header("Authorization", "Bearer " + hrToken))
                .andExpect(status().isBadRequest());
        mockMvc.perform(patch("/api/hr/terminations/" + termId + "/approve")
                        .header("Authorization", "Bearer " + hrToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"reviewNote\":\"HR attempt\"}"))
                .andExpect(status().isForbidden());

        // ADMIN approves -> APPROVED
        mockMvc.perform(patch("/api/hr/terminations/" + termId + "/approve")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"reviewNote\":\"Đồng ý sa thải theo đề xuất trưởng phòng\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("APPROVED"));

        // HR executes -> EXECUTED, employee becomes INACTIVE and user login is disabled
        mockMvc.perform(patch("/api/hr/terminations/" + termId + "/execute")
                        .header("Authorization", "Bearer " + hrToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("EXECUTED"));

        mockMvc.perform(get("/api/hr/employees/" + testEmpId)
                        .header("Authorization", "Bearer " + hrToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("INACTIVE"));

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"" + testUsername + "\",\"password\":\"Password@123\"}"))
                .andExpect(status().isUnauthorized());
    }

    private String login(String username) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"" + username + "\",\"password\":\"Password@123\"}"))
                .andExpect(status().isOk())
                .andReturn();
        Matcher matcher = TOKEN_PATTERN.matcher(result.getResponse().getContentAsString());
        assertThat(matcher.find()).isTrue();
        return matcher.group(1);
    }
}
