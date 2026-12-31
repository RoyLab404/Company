package com.company.app.hr.payroll;

import com.company.app.common.BusinessRuleException;
import com.company.app.common.ExcelExportHelper;
import com.company.app.common.ResourceNotFoundException;
import com.company.app.hr.attendance.Attendance;
import com.company.app.hr.attendance.AttendanceRepository;
import com.company.app.hr.attendance.AttendanceStatus;
import com.company.app.hr.department.Department;
import com.company.app.hr.department.DepartmentRepository;
import com.company.app.hr.employee.Employee;
import com.company.app.hr.employee.EmployeeRepository;
import com.company.app.hr.employee.EmployeeStatus;
import com.company.app.sales.order.SalesOrderRepository;
import com.company.app.security.CurrentUser;
import com.company.app.security.audit.AuditLogService;
import com.lowagie.text.Document;
import com.lowagie.text.Element;
import com.lowagie.text.Font;
import com.lowagie.text.PageSize;
import com.lowagie.text.Paragraph;
import com.lowagie.text.Phrase;
import com.lowagie.text.pdf.BaseFont;
import com.lowagie.text.pdf.PdfPCell;
import com.lowagie.text.pdf.PdfPTable;
import com.lowagie.text.pdf.PdfWriter;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import org.springframework.core.io.ClassPathResource;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.text.NumberFormat;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class PayrollService {

    private static final BigDecimal STANDARD_WORKING_DAYS = new BigDecimal("22.0");
    private static final BigDecimal STANDARD_HOURS_PER_MONTH = new BigDecimal("176");
    private static final BigDecimal INSURANCE_RATE = new BigDecimal("0.105");
    private static final BigDecimal PERSONAL_DEDUCTION = new BigDecimal("11000000");

    private final PayrollRepository payrollRepository;
    private final EmployeeRepository employeeRepository;
    private final DepartmentRepository departmentRepository;
    private final SalesOrderRepository salesOrderRepository;
    private final AttendanceRepository attendanceRepository;
    private final AuditLogService auditLogService;

    public PayrollService(
            PayrollRepository payrollRepository,
            EmployeeRepository employeeRepository,
            DepartmentRepository departmentRepository,
            SalesOrderRepository salesOrderRepository,
            AttendanceRepository attendanceRepository,
            AuditLogService auditLogService
    ) {
        this.payrollRepository = payrollRepository;
        this.employeeRepository = employeeRepository;
        this.departmentRepository = departmentRepository;
        this.salesOrderRepository = salesOrderRepository;
        this.attendanceRepository = attendanceRepository;
        this.auditLogService = auditLogService;
    }

    @Transactional(readOnly = true)
    public List<PayrollDto> list(String periodMonth, CurrentUser currentUser) {
        List<Payroll> rows = (periodMonth != null && !periodMonth.isBlank() && !"ALL".equalsIgnoreCase(periodMonth))
                ? payrollRepository.findByPeriodMonthOrderByNetSalaryDesc(periodMonth.trim())
                : payrollRepository.findAllByOrderByPeriodMonthDescCreatedAtDesc();

        Map<UUID, Employee> empMap = employeeRepository.findAll().stream()
                .collect(Collectors.toMap(Employee::getId, Function.identity()));
        Map<UUID, Department> deptMap = departmentRepository.findAll().stream()
                .collect(Collectors.toMap(Department::getId, Function.identity()));

        return rows.stream()
                .filter(p -> currentUser.isAdmin()
                        || currentUser.isHr()
                        || p.getEmployeeId().equals(currentUser.employeeId()))
                .map(p -> toDto(p, empMap.get(p.getEmployeeId()), deptMap.get(p.getDepartmentId())))
                .toList();
    }

    @Transactional(readOnly = true)
    public Page<PayrollDto> search(String periodMonth, int page, int size, CurrentUser currentUser) {
        List<PayrollDto> all = list(periodMonth, currentUser);
        int safePage = Math.max(page, 0);
        int safeSize = Math.min(Math.max(size, 1), 100);
        PageRequest pageable = PageRequest.of(safePage, safeSize);
        int start = (int) pageable.getOffset();
        if (start >= all.size()) {
            return new PageImpl<>(List.of(), pageable, all.size());
        }
        int end = Math.min(start + safeSize, all.size());
        return new PageImpl<>(all.subList(start, end), pageable, all.size());
    }

    @Transactional(readOnly = true)
    public byte[] exportExcel(String periodMonth, CurrentUser currentUser) {
        List<PayrollDto> rows = list(periodMonth, currentUser);
        List<String> headers = List.of(
                "Kỳ", "Mã NV", "Họ tên", "Phòng ban", "Ngày công", "Giờ OT",
                "Lương cứng", "Lương OT", "Doanh số PAID", "Hoa hồng", "Bảo hiểm (10.5%)", "Thuế TNCN", "Thực nhận", "Trạng thái"
        );
        List<List<Object>> body = rows.stream()
                .map(p -> List.<Object>of(
                        p.periodMonth(),
                        p.employeeCode() != null ? p.employeeCode() : "",
                        p.employeeName() != null ? p.employeeName() : "",
                        p.departmentName() != null ? p.departmentName() : "",
                        p.workingDays(),
                        p.overtimeHours(),
                        p.baseSalary(),
                        p.overtimePay(),
                        p.salesRevenue(),
                        p.commissionAmount(),
                        p.insuranceDeduction(),
                        p.taxDeduction(),
                        p.netSalary(),
                        p.status().name()
                ))
                .toList();
        return ExcelExportHelper.buildWorkbook("BangLuong", headers, body);
    }

    @Transactional(readOnly = true)
    public byte[] generatePayslipPdf(UUID id) {
        PayrollDto dto = getById(id);
        try (ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Document doc = new Document(PageSize.A4, 40, 40, 42, 42);
            PdfWriter.getInstance(doc, out);
            doc.open();

            byte[] regBytes = new ClassPathResource("fonts/Carlito-Regular.ttf").getInputStream().readAllBytes();
            byte[] boldBytes = new ClassPathResource("fonts/Carlito-Bold.ttf").getInputStream().readAllBytes();
            BaseFont bfReg = BaseFont.createFont("Carlito-Regular.ttf", BaseFont.IDENTITY_H, BaseFont.EMBEDDED, true, regBytes, null);
            BaseFont bfBold = BaseFont.createFont("Carlito-Bold.ttf", BaseFont.IDENTITY_H, BaseFont.EMBEDDED, true, boldBytes, null);

            Font titleFont = new Font(bfBold, 16, Font.NORMAL, new Color(20, 30, 50));
            Font subFont = new Font(bfReg, 10, Font.NORMAL, new Color(100, 110, 125));
            Font sectionFont = new Font(bfBold, 11, Font.NORMAL, new Color(30, 41, 59));
            Font bodyFont = new Font(bfReg, 10.5f, Font.NORMAL, new Color(30, 30, 30));
            Font boldFont = new Font(bfBold, 10.5f, Font.NORMAL, new Color(15, 23, 42));

            Paragraph header = new Paragraph("PHIẾU LƯƠNG NHÂN VIÊN (PAYSLIP)", titleFont);
            header.setAlignment(Element.ALIGN_CENTER);
            doc.add(header);

            Paragraph sub = new Paragraph("Company Ops Suite • Kỳ lương: " + dto.periodMonth() + " • Trạng thái: " + dto.status(), subFont);
            sub.setAlignment(Element.ALIGN_CENTER);
            sub.setSpacingAfter(18);
            doc.add(sub);

            PdfPTable infoTable = new PdfPTable(2);
            infoTable.setWidthPercentage(100);
            infoTable.setSpacingAfter(16);
            addCell(infoTable, "Mã nhân viên: " + dto.employeeCode(), bodyFont, false);
            addCell(infoTable, "Phòng ban: " + dto.departmentName(), bodyFont, false);
            addCell(infoTable, "Họ và tên: " + dto.employeeName(), boldFont, false);
            addCell(infoTable, "Ngày công / Giờ OT: " + dto.workingDays() + " ngày / " + dto.overtimeHours() + " giờ", bodyFont, false);
            doc.add(infoTable);

            PdfPTable table = new PdfPTable(new float[]{3.2f, 1.8f});
            table.setWidthPercentage(100);
            addHeaderCell(table, "Khoản mục thu nhập & khấu trừ", sectionFont);
            addHeaderCell(table, "Số tiền (VND)", sectionFont);

            NumberFormat nf = NumberFormat.getNumberInstance(Locale.of("vi", "VN"));
            nf.setMaximumFractionDigits(0);

            addRow(table, "Lương cơ bản theo ngày công (" + dto.workingDays() + "/22 ngày)", nf.format(dto.baseSalary()) + " đ", bodyFont);
            addRow(table, "Lương làm thêm giờ (OT " + dto.overtimeHours() + "h × 1.5)", nf.format(dto.overtimePay()) + " đ", bodyFont);
            addRow(table, "Doanh số PAID ghi nhận trong kỳ", nf.format(dto.salesRevenue()) + " đ", bodyFont);
            addRow(table, "Hoa hồng doanh số", "+ " + nf.format(dto.commissionAmount()) + " đ", bodyFont);
            addRow(table, "Thưởng khác", "+ " + nf.format(dto.bonus()) + " đ", bodyFont);
            addRow(table, "Khấu trừ BHXH / BHYT / BHTN (10.5%)", "- " + nf.format(dto.insuranceDeduction()) + " đ", bodyFont);
            addRow(table, "Thuế TNCN tạm tính", "- " + nf.format(dto.taxDeduction()) + " đ", bodyFont);
            addRow(table, "Khấu trừ khác", "- " + nf.format(dto.deduction()) + " đ", bodyFont);
            addRow(table, "THỰC LĨNH (NET SALARY)", nf.format(dto.netSalary()) + " đ", boldFont);

            doc.add(table);

            Paragraph footer = new Paragraph(
                    "\nChứng từ được xuất tự động từ hệ thống Company Ops Suite (đã kiểm tra quyền truy cập cấp đối tượng & PostgreSQL RLS).",
                    subFont);
            footer.setSpacingBefore(14);
            doc.add(footer);

            doc.close();
            return out.toByteArray();
        } catch (Exception ex) {
            throw new IllegalStateException("Failed to generate payslip PDF", ex);
        }
    }

    @Transactional(readOnly = true)
    public PayrollDto getById(UUID id) {
        Payroll p = payrollRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Payroll not found"));
        Employee emp = employeeRepository.findById(p.getEmployeeId()).orElse(null);
        Department dept = departmentRepository.findById(p.getDepartmentId()).orElse(null);
        return toDto(p, emp, dept);
    }

    @Transactional
    public List<PayrollDto> generateForMonth(GeneratePayrollRequest request) {
        YearMonth ym = YearMonth.parse(request.periodMonth().trim());
        LocalDate start = ym.atDay(1);
        LocalDate end = ym.atEndOfMonth();

        Map<UUID, Department> deptMap = departmentRepository.findAll().stream()
                .collect(Collectors.toMap(Department::getId, Function.identity()));

        List<Employee> activeEmployees = employeeRepository.findAllByOrderByEmployeeCodeAsc().stream()
                .filter(e -> e.getStatus() == EmployeeStatus.ACTIVE)
                .toList();

        List<PayrollDto> result = new ArrayList<>();
        for (Employee emp : activeEmployees) {
            Payroll payroll = payrollRepository.findByEmployeeIdAndPeriodMonth(emp.getId(), ym.toString())
                    .orElseGet(Payroll::new);

            if (payroll.getId() != null && payroll.getStatus() != PayrollStatus.DRAFT) {
                result.add(toDto(payroll, emp, deptMap.get(emp.getDepartmentId())));
                continue;
            }

            List<Attendance> monthAttendances = attendanceRepository.findByEmployeeIdAndWorkDateBetween(emp.getId(), start, end);
            long absentDays = monthAttendances.stream()
                    .filter(a -> a.getStatus() == AttendanceStatus.ABSENT)
                    .count();
            BigDecimal workingDays = STANDARD_WORKING_DAYS.subtract(BigDecimal.valueOf(absentDays)).max(BigDecimal.ZERO);

            BigDecimal otHours = monthAttendances.stream()
                    .filter(a -> a.getStatus() == AttendanceStatus.PRESENT)
                    .map(a -> a.getWorkHours().subtract(new BigDecimal("8.00")).max(BigDecimal.ZERO))
                    .reduce(BigDecimal.ZERO, BigDecimal::add)
                    .setScale(2, RoundingMode.HALF_UP);

            BigDecimal proratedBase = emp.getBaseSalary()
                    .multiply(workingDays)
                    .divide(STANDARD_WORKING_DAYS, 2, RoundingMode.HALF_UP);

            BigDecimal hourlyRate = emp.getBaseSalary().divide(STANDARD_HOURS_PER_MONTH, 2, RoundingMode.HALF_UP);
            BigDecimal otPay = otHours.multiply(hourlyRate).multiply(new BigDecimal("1.5"))
                    .setScale(2, RoundingMode.HALF_UP);

            BigDecimal revenue = salesOrderRepository.sumPaidRevenueByEmployeeAndDateRange(emp.getId(), start, end);
            BigDecimal commission = revenue.multiply(emp.getCommissionRate()).setScale(2, RoundingMode.HALF_UP);

            BigDecimal bonus = payroll.getBonus() != null ? payroll.getBonus() : BigDecimal.ZERO;
            BigDecimal otherDeduction = payroll.getDeduction() != null ? payroll.getDeduction() : BigDecimal.ZERO;

            BigDecimal insurance = emp.getBaseSalary().multiply(INSURANCE_RATE).setScale(2, RoundingMode.HALF_UP);
            BigDecimal gross = proratedBase.add(otPay).add(commission).add(bonus);
            BigDecimal taxable = gross.subtract(insurance).subtract(PERSONAL_DEDUCTION).max(BigDecimal.ZERO);
            BigDecimal tax = calculateVietnamPit(taxable).setScale(2, RoundingMode.HALF_UP);

            BigDecimal net = gross.subtract(insurance).subtract(tax).subtract(otherDeduction).max(BigDecimal.ZERO);

            payroll.setEmployeeId(emp.getId());
            payroll.setDepartmentId(emp.getDepartmentId());
            payroll.setPeriodMonth(ym.toString());
            payroll.setBaseSalary(proratedBase);
            payroll.setWorkingDays(workingDays);
            payroll.setOvertimeHours(otHours);
            payroll.setOvertimePay(otPay);
            payroll.setSalesRevenue(revenue);
            payroll.setCommissionAmount(commission);
            payroll.setBonus(bonus);
            payroll.setInsuranceDeduction(insurance);
            payroll.setTaxDeduction(tax);
            payroll.setDeduction(otherDeduction);
            payroll.setNetSalary(net);
            payroll.setStatus(PayrollStatus.DRAFT);

            Payroll saved = payrollRepository.save(payroll);
            result.add(toDto(saved, emp, deptMap.get(emp.getDepartmentId())));
        }

        auditLogService.recordAllowed("PAYROLL_GENERATED", "Payroll", ym.toString(),
                "Generated payroll for period " + ym + " (" + result.size() + " employees)");
        return result;
    }

    @Transactional
    public PayrollDto updateStatus(UUID id, PayrollStatus newStatus) {
        Payroll payroll = payrollRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Payroll not found"));

        if (payroll.getStatus() == PayrollStatus.PAID) {
            throw new BusinessRuleException("Paid payroll cannot be modified");
        }
        if (payroll.getStatus() == PayrollStatus.DRAFT && newStatus == PayrollStatus.PAID) {
            throw new BusinessRuleException("Payroll must be FINALIZED before marking PAID");
        }
        payroll.setStatus(newStatus);
        Payroll saved = payrollRepository.save(payroll);

        auditLogService.recordAllowed("PAYROLL_STATUS_CHANGED", "Payroll", saved.getId().toString(),
                "Changed payroll status to " + newStatus);
        Employee emp = employeeRepository.findById(saved.getEmployeeId()).orElse(null);
        Department dept = departmentRepository.findById(saved.getDepartmentId()).orElse(null);
        return toDto(saved, emp, dept);
    }

    private BigDecimal calculateVietnamPit(BigDecimal taxable) {
        double income = taxable.doubleValue();
        if (income <= 0) return BigDecimal.ZERO;
        double tax = 0;
        double[] limits = {5_000_000, 10_000_000, 18_000_000, 32_000_000, 52_000_000, 80_000_000};
        double[] rates = {0.05, 0.10, 0.15, 0.20, 0.25, 0.30, 0.35};
        double prev = 0;
        for (int i = 0; i < limits.length; i++) {
            if (income <= limits[i]) {
                tax += (income - prev) * rates[i];
                return BigDecimal.valueOf(Math.round(tax));
            }
            tax += (limits[i] - prev) * rates[i];
            prev = limits[i];
        }
        tax += (income - prev) * rates[rates.length - 1];
        return BigDecimal.valueOf(Math.round(tax));
    }

    private void addHeaderCell(PdfPTable table, String text, Font font) {
        PdfPCell cell = new PdfPCell(new Phrase(text, font));
        cell.setBackgroundColor(new Color(241, 245, 249));
        cell.setPadding(8);
        table.addCell(cell);
    }

    private void addRow(PdfPTable table, String label, String value, Font font) {
        addCell(table, label, font, true);
        PdfPCell valCell = new PdfPCell(new Phrase(value, font));
        valCell.setHorizontalAlignment(Element.ALIGN_RIGHT);
        valCell.setPadding(7);
        table.addCell(valCell);
    }

    private void addCell(PdfPTable table, String text, Font font, boolean bordered) {
        PdfPCell cell = new PdfPCell(new Phrase(text, font));
        cell.setPadding(7);
        if (!bordered) {
            cell.setBorder(PdfPCell.NO_BORDER);
        }
        table.addCell(cell);
    }

    private PayrollDto toDto(Payroll p, Employee emp, Department dept) {
        return new PayrollDto(
                p.getId(),
                p.getEmployeeId(),
                emp != null ? emp.getEmployeeCode() : null,
                emp != null ? emp.getFullName() : null,
                p.getDepartmentId(),
                dept != null ? dept.getName() : null,
                p.getPeriodMonth(),
                p.getBaseSalary(),
                p.getWorkingDays(),
                p.getOvertimeHours(),
                p.getOvertimePay(),
                p.getSalesRevenue(),
                p.getCommissionAmount(),
                p.getBonus(),
                p.getInsuranceDeduction(),
                p.getTaxDeduction(),
                p.getDeduction(),
                p.getNetSalary(),
                p.getStatus()
        );
    }

    public record PayrollDto(
            UUID id,
            UUID employeeId,
            String employeeCode,
            String employeeName,
            UUID departmentId,
            String departmentName,
            String periodMonth,
            BigDecimal baseSalary,
            BigDecimal workingDays,
            BigDecimal overtimeHours,
            BigDecimal overtimePay,
            BigDecimal salesRevenue,
            BigDecimal commissionAmount,
            BigDecimal bonus,
            BigDecimal insuranceDeduction,
            BigDecimal taxDeduction,
            BigDecimal deduction,
            BigDecimal netSalary,
            PayrollStatus status
    ) {
    }

    public record GeneratePayrollRequest(
            @NotBlank(message = "periodMonth is required")
            @Pattern(regexp = "\\d{4}-\\d{2}", message = "periodMonth must be YYYY-MM")
            String periodMonth
    ) {
    }

    public record UpdatePayrollStatusRequest(
            @NotNull(message = "Status is required") PayrollStatus status
    ) {
    }
}
