package com.company.app.sales.order;

import com.company.app.common.BusinessRuleException;
import com.company.app.common.ExcelExportHelper;
import com.company.app.common.ResourceNotFoundException;
import com.company.app.common.UuidV7Generator;
import com.company.app.hr.department.Department;
import com.company.app.hr.department.DepartmentRepository;
import com.company.app.hr.employee.Employee;
import com.company.app.hr.employee.EmployeeRepository;
import com.company.app.sales.customer.Customer;
import com.company.app.sales.customer.CustomerRepository;
import com.company.app.sales.product.Product;
import com.company.app.sales.product.ProductRepository;
import com.company.app.security.CurrentUser;
import com.company.app.security.audit.AuditLogService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class SalesOrderService {

    private static final DateTimeFormatter YM_COMPACT = DateTimeFormatter.ofPattern("yyyyMM");

    private final SalesOrderRepository salesOrderRepository;
    private final OrderItemRepository orderItemRepository;
    private final ProductRepository productRepository;
    private final CustomerRepository customerRepository;
    private final EmployeeRepository employeeRepository;
    private final DepartmentRepository departmentRepository;
    private final AuditLogService auditLogService;

    public SalesOrderService(
            SalesOrderRepository salesOrderRepository,
            OrderItemRepository orderItemRepository,
            ProductRepository productRepository,
            CustomerRepository customerRepository,
            EmployeeRepository employeeRepository,
            DepartmentRepository departmentRepository,
            AuditLogService auditLogService
    ) {
        this.salesOrderRepository = salesOrderRepository;
        this.orderItemRepository = orderItemRepository;
        this.productRepository = productRepository;
        this.customerRepository = customerRepository;
        this.employeeRepository = employeeRepository;
        this.departmentRepository = departmentRepository;
        this.auditLogService = auditLogService;
    }

    @Transactional(readOnly = true)
    public List<SalesOrderDto> list(OrderStatus status, String periodMonth, CurrentUser currentUser) {
        return queryFiltered(null, status, periodMonth, currentUser);
    }

    @Transactional(readOnly = true)
    public Page<SalesOrderDto> search(
            String q,
            OrderStatus status,
            String periodMonth,
            int page,
            int size,
            CurrentUser currentUser
    ) {
        List<SalesOrderDto> all = queryFiltered(q, status, periodMonth, currentUser);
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
    public byte[] exportExcel(OrderStatus status, String periodMonth, CurrentUser currentUser) {
        List<SalesOrderDto> rows = queryFiltered(null, status, periodMonth, currentUser);
        List<String> headers = List.of(
                "Mã đơn", "Khách hàng", "Nhân viên KD", "Phòng ban", "Ngày đơn", "Trạng thái", "Giá trị (VND)", "Ghi chú"
        );
        List<List<Object>> body = rows.stream()
                .map(o -> List.<Object>of(
                        o.orderCode(),
                        o.customerName() != null ? o.customerName() : "",
                        o.salesEmployeeName() != null ? o.salesEmployeeName() : "",
                        o.departmentName() != null ? o.departmentName() : "",
                        o.orderDate().toString(),
                        o.status().name(),
                        o.totalAmount(),
                        o.note() != null ? o.note() : ""
                ))
                .toList();
        return ExcelExportHelper.buildWorkbook("DonHang", headers, body);
    }

    @Transactional(readOnly = true)
    public SalesOrderDto getById(UUID id) {
        SalesOrder order = salesOrderRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Sales order not found"));
        Customer customer = customerRepository.findById(order.getCustomerId()).orElse(null);
        Employee emp = employeeRepository.findById(order.getSalesEmployeeId()).orElse(null);
        Department dept = departmentRepository.findById(order.getDepartmentId()).orElse(null);
        List<OrderItemDto> items = orderItemRepository.findByOrderId(order.getId()).stream()
                .map(this::toItemDto)
                .toList();
        return toDto(order, customer, emp, dept, items);
    }

    @Transactional
    public SalesOrderDto create(CreateOrderRequest request, CurrentUser currentUser) {
        Customer customer = customerRepository.findById(request.customerId())
                .orElseThrow(() -> new ResourceNotFoundException("Customer not found"));

        LocalDate orderDate = request.orderDate() != null ? request.orderDate() : LocalDate.now();
        String suffix = UuidV7Generator.next().toString().replace("-", "").substring(24, 30).toUpperCase();

        List<OrderItem> pendingItems = new ArrayList<>();
        BigDecimal computedTotal = BigDecimal.ZERO;

        if (request.items() != null && !request.items().isEmpty()) {
            for (OrderItemRequest itemReq : request.items()) {
                Product product = productRepository.findById(itemReq.productId())
                        .orElseThrow(() -> new ResourceNotFoundException("Product not found"));
                if (!product.isActive()) {
                    throw new BusinessRuleException("Product is inactive: " + product.getSku());
                }
                if (product.getStockQuantity() < itemReq.quantity()) {
                    throw new BusinessRuleException("Insufficient stock for product: " + product.getSku());
                }
                product.setStockQuantity(product.getStockQuantity() - itemReq.quantity());
                productRepository.save(product);

                BigDecimal lineTotal = product.getUnitPrice().multiply(BigDecimal.valueOf(itemReq.quantity()));
                computedTotal = computedTotal.add(lineTotal);

                OrderItem item = new OrderItem();
                item.setProductId(product.getId());
                item.setProductName(product.getName());
                item.setQuantity(itemReq.quantity());
                item.setUnitPrice(product.getUnitPrice());
                item.setLineTotal(lineTotal);
                pendingItems.add(item);
            }
        } else {
            if (request.totalAmount() == null || request.totalAmount().compareTo(BigDecimal.ZERO) <= 0) {
                throw new BusinessRuleException("Total amount or order items are required");
            }
            computedTotal = request.totalAmount();
        }

        SalesOrder order = new SalesOrder();
        order.setOrderCode("ORD-" + YearMonth.from(orderDate).format(YM_COMPACT) + "-" + suffix);
        order.setCustomerId(customer.getId());
        order.setSalesEmployeeId(currentUser.employeeId());
        order.setDepartmentId(currentUser.departmentId());
        order.setTotalAmount(computedTotal);
        order.setStatus(OrderStatus.DRAFT);
        order.setOrderDate(orderDate);
        order.setNote(request.note());

        SalesOrder saved = salesOrderRepository.save(order);
        for (OrderItem item : pendingItems) {
            item.setOrderId(saved.getId());
        }
        List<OrderItemDto> savedItems = pendingItems.isEmpty()
                ? List.of()
                : orderItemRepository.saveAll(pendingItems).stream().map(this::toItemDto).toList();

        Employee emp = employeeRepository.findById(saved.getSalesEmployeeId()).orElse(null);
        Department dept = departmentRepository.findById(saved.getDepartmentId()).orElse(null);
        return toDto(saved, customer, emp, dept, savedItems);
    }

    @Transactional
    public SalesOrderDto updateStatus(UUID id, OrderStatus newStatus, CurrentUser currentUser) {
        SalesOrder order = salesOrderRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Sales order not found"));

        if (order.getStatus() == OrderStatus.PAID || order.getStatus() == OrderStatus.CANCELLED) {
            throw new BusinessRuleException("Completed or cancelled order cannot be modified");
        }
        if (newStatus == OrderStatus.PAID && currentUser.isStaff()) {
            throw new AccessDeniedException("Only managers or admins can mark an order as PAID");
        }
        if (order.getStatus() == OrderStatus.DRAFT && newStatus == OrderStatus.PAID) {
            throw new BusinessRuleException("Order must be CONFIRMED before marking PAID");
        }

        if (newStatus == OrderStatus.CANCELLED) {
            List<OrderItem> items = orderItemRepository.findByOrderId(order.getId());
            for (OrderItem item : items) {
                productRepository.findById(item.getProductId()).ifPresent(p -> {
                    p.setStockQuantity(p.getStockQuantity() + item.getQuantity());
                    productRepository.save(p);
                });
            }
        }

        order.setStatus(newStatus);
        if (newStatus == OrderStatus.PAID) {
            order.setPaidAt(Instant.now());
        }
        SalesOrder saved = salesOrderRepository.save(order);

        auditLogService.recordAllowed("ORDER_STATUS_CHANGED", "SalesOrder", saved.getId().toString(),
                "Order " + saved.getOrderCode() + " changed to " + newStatus);

        Customer customer = customerRepository.findById(saved.getCustomerId()).orElse(null);
        Employee emp = employeeRepository.findById(saved.getSalesEmployeeId()).orElse(null);
        Department dept = departmentRepository.findById(saved.getDepartmentId()).orElse(null);
        List<OrderItemDto> items = orderItemRepository.findByOrderId(saved.getId()).stream()
                .map(this::toItemDto)
                .toList();
        return toDto(saved, customer, emp, dept, items);
    }

    private List<SalesOrderDto> queryFiltered(
            String q,
            OrderStatus status,
            String periodMonth,
            CurrentUser currentUser
    ) {
        List<SalesOrder> orders;
        if (currentUser.isAdmin()) {
            orders = salesOrderRepository.findAllByOrderByOrderDateDescCreatedAtDesc();
        } else if (currentUser.isManager()) {
            orders = salesOrderRepository.findByDepartmentIdOrderByOrderDateDescCreatedAtDesc(currentUser.departmentId());
        } else {
            orders = salesOrderRepository.findBySalesEmployeeIdOrderByOrderDateDescCreatedAtDesc(currentUser.employeeId());
        }

        YearMonth filterYm = (periodMonth != null && !periodMonth.isBlank() && !"ALL".equalsIgnoreCase(periodMonth))
                ? YearMonth.parse(periodMonth.trim())
                : null;
        String query = (q != null && !q.isBlank()) ? q.trim().toLowerCase() : null;

        Map<UUID, Customer> customerMap = customerRepository.findAll().stream()
                .collect(Collectors.toMap(Customer::getId, Function.identity()));
        Map<UUID, Employee> empMap = employeeRepository.findAll().stream()
                .collect(Collectors.toMap(Employee::getId, Function.identity()));
        Map<UUID, Department> deptMap = departmentRepository.findAll().stream()
                .collect(Collectors.toMap(Department::getId, Function.identity()));

        List<UUID> orderIds = orders.stream().map(SalesOrder::getId).toList();
        Map<UUID, List<OrderItemDto>> itemMap = orderIds.isEmpty()
                ? Map.of()
                : orderItemRepository.findByOrderIdIn(orderIds).stream()
                        .collect(Collectors.groupingBy(
                                OrderItem::getOrderId,
                                Collectors.mapping(this::toItemDto, Collectors.toList())
                        ));

        return orders.stream()
                .filter(o -> status == null || o.getStatus() == status)
                .filter(o -> filterYm == null || YearMonth.from(o.getOrderDate()).equals(filterYm))
                .map(o -> toDto(
                        o,
                        customerMap.get(o.getCustomerId()),
                        empMap.get(o.getSalesEmployeeId()),
                        deptMap.get(o.getDepartmentId()),
                        itemMap.getOrDefault(o.getId(), List.of())
                ))
                .filter(dto -> query == null
                        || dto.orderCode().toLowerCase().contains(query)
                        || (dto.customerName() != null && dto.customerName().toLowerCase().contains(query))
                        || (dto.salesEmployeeName() != null && dto.salesEmployeeName().toLowerCase().contains(query)))
                .toList();
    }

    private OrderItemDto toItemDto(OrderItem i) {
        return new OrderItemDto(i.getId(), i.getProductId(), i.getProductName(), i.getQuantity(), i.getUnitPrice(), i.getLineTotal());
    }

    private SalesOrderDto toDto(SalesOrder o, Customer c, Employee emp, Department dept, List<OrderItemDto> items) {
        return new SalesOrderDto(
                o.getId(),
                o.getOrderCode(),
                o.getCustomerId(),
                c != null ? c.getName() : null,
                o.getSalesEmployeeId(),
                emp != null ? emp.getFullName() : null,
                o.getDepartmentId(),
                dept != null ? dept.getName() : null,
                o.getTotalAmount(),
                o.getStatus(),
                o.getOrderDate(),
                o.getPaidAt(),
                o.getNote(),
                items
        );
    }

    public record OrderItemDto(
            UUID id,
            UUID productId,
            String productName,
            Integer quantity,
            BigDecimal unitPrice,
            BigDecimal lineTotal
    ) {
    }

    public record OrderItemRequest(
            @NotNull(message = "Product ID is required") UUID productId,
            @NotNull(message = "Quantity is required") @Min(1) Integer quantity
    ) {
    }

    public record SalesOrderDto(
            UUID id,
            String orderCode,
            UUID customerId,
            String customerName,
            UUID salesEmployeeId,
            String salesEmployeeName,
            UUID departmentId,
            String departmentName,
            BigDecimal totalAmount,
            OrderStatus status,
            LocalDate orderDate,
            Instant paidAt,
            String note,
            List<OrderItemDto> items
    ) {
    }

    public record CreateOrderRequest(
            @NotNull(message = "Customer ID is required") UUID customerId,
            @DecimalMin("1.0") BigDecimal totalAmount,
            LocalDate orderDate,
            String note,
            @Valid List<OrderItemRequest> items
    ) {
    }

    public record UpdateOrderStatusRequest(
            @NotNull(message = "Status is required") OrderStatus status
    ) {
    }
}
