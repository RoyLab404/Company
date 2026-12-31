package com.company.app.sales.inquiry;

import com.company.app.common.ApiResponse;
import com.company.app.common.BusinessRuleException;
import com.company.app.common.ResourceNotFoundException;
import com.company.app.common.UuidV7Generator;
import com.company.app.sales.product.Product;
import com.company.app.sales.product.ProductRepository;
import com.company.app.security.audit.AuditLogService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.math.BigDecimal;
import java.time.YearMonth;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/public")
public class PublicStorefrontController {

    private static final DateTimeFormatter YM_COMPACT = DateTimeFormatter.ofPattern("yyyyMM");

    private final ProductRepository productRepository;
    private final ProductInquiryRepository inquiryRepository;
    private final AuditLogService auditLogService;

    public PublicStorefrontController(
            ProductRepository productRepository,
            ProductInquiryRepository inquiryRepository,
            AuditLogService auditLogService
    ) {
        this.productRepository = productRepository;
        this.inquiryRepository = inquiryRepository;
        this.auditLogService = auditLogService;
    }

    @GetMapping("/products")
    @Transactional(readOnly = true)
    public ApiResponse<List<PublicProductDto>> listPublicProducts() {
        List<PublicProductDto> items = productRepository.findAllByOrderBySkuAsc().stream()
                .filter(Product::isActive)
                .map(p -> new PublicProductDto(
                        p.getId(),
                        p.getSku(),
                        p.getName(),
                        p.getCategory(),
                        p.getUnitPrice(),
                        p.getStockQuantity() > 0,
                        p.getStockQuantity()
                ))
                .toList();
        return ApiResponse.ok(items);
    }

    @PostMapping("/inquiries")
    @Transactional
    public ApiResponse<InquirySubmissionResult> submitInquiry(@Valid @RequestBody CreateInquiryRequest request) {
        BigDecimal total = BigDecimal.ZERO;
        List<String> summaryParts = new ArrayList<>();

        for (InquiryItem item : request.items()) {
            Product product = productRepository.findById(item.productId())
                    .orElseThrow(() -> new ResourceNotFoundException("Product not found"));
            if (!product.isActive()) {
                throw new BusinessRuleException("Product is unavailable: " + product.getSku());
            }
            BigDecimal line = product.getUnitPrice().multiply(BigDecimal.valueOf(item.quantity()));
            total = total.add(line);
            summaryParts.add(product.getName() + " x" + item.quantity());
        }

        String suffix = UuidV7Generator.next().toString().replace("-", "").substring(24, 30).toUpperCase();
        ProductInquiry inquiry = new ProductInquiry();
        inquiry.setInquiryCode("INQ-" + YearMonth.now().format(YM_COMPACT) + "-" + suffix);
        inquiry.setCustomerName(request.customerName().trim());
        inquiry.setCompanyName(request.companyName() != null ? request.companyName().trim() : null);
        inquiry.setEmail(request.email().trim().toLowerCase());
        inquiry.setPhone(request.phone().trim());
        inquiry.setTotalEstimate(total);
        inquiry.setItemsSummary(String.join(", ", summaryParts));
        inquiry.setNote(request.note() != null ? request.note().trim() : null);
        inquiry.setStatus(InquiryStatus.NEW);

        ProductInquiry saved = inquiryRepository.save(inquiry);
        auditLogService.recordAllowed("PUBLIC_INQUIRY_CREATED", "ProductInquiry", saved.getId().toString(),
                "Public quote request " + saved.getInquiryCode() + " from " + saved.getEmail());

        return ApiResponse.ok(new InquirySubmissionResult(
                saved.getId(),
                saved.getInquiryCode(),
                saved.getTotalEstimate(),
                saved.getItemsSummary()
        ));
    }

    public record PublicProductDto(
            UUID id,
            String sku,
            String name,
            String category,
            BigDecimal unitPrice,
            boolean inStock,
            Integer stockQuantity
    ) {
    }

    public record InquiryItem(
            @NotNull(message = "Product ID is required") UUID productId,
            @NotNull(message = "Quantity is required") @Min(1) Integer quantity
    ) {
    }

    public record CreateInquiryRequest(
            @NotBlank(message = "Customer name is required") String customerName,
            String companyName,
            @NotBlank(message = "Email is required") @Email(message = "Invalid email") String email,
            @NotBlank(message = "Phone is required") String phone,
            String note,
            @NotEmpty(message = "Select at least one product") @Valid List<InquiryItem> items
    ) {
    }

    public record InquirySubmissionResult(
            UUID id,
            String inquiryCode,
            BigDecimal totalEstimate,
            String itemsSummary
    ) {
    }
}
