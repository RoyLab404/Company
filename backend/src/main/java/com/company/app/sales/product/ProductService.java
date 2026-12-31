package com.company.app.sales.product;

import com.company.app.common.BusinessRuleException;
import com.company.app.common.ResourceNotFoundException;
import com.company.app.security.audit.AuditLogService;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

@Service
public class ProductService {

    private final ProductRepository productRepository;
    private final AuditLogService auditLogService;

    public ProductService(ProductRepository productRepository, AuditLogService auditLogService) {
        this.productRepository = productRepository;
        this.auditLogService = auditLogService;
    }

    @Transactional(readOnly = true)
    public List<ProductDto> list() {
        return productRepository.findAllByOrderBySkuAsc().stream()
                .map(this::toDto)
                .toList();
    }

    @Transactional
    public ProductDto create(CreateProductRequest request) {
        String sku = request.sku().trim().toUpperCase();
        if (productRepository.existsBySkuIgnoreCase(sku)) {
            throw new BusinessRuleException("SKU already exists: " + sku);
        }
        Product product = new Product();
        product.setSku(sku);
        product.setName(request.name().trim());
        product.setCategory(request.category().trim());
        product.setUnitPrice(request.unitPrice());
        product.setStockQuantity(request.stockQuantity());
        product.setActive(true);

        Product saved = productRepository.save(product);
        auditLogService.recordAllowed("PRODUCT_CREATED", "Product", saved.getId().toString(),
                "Created product " + saved.getSku());
        return toDto(saved);
    }

    @Transactional
    public ProductDto update(UUID id, UpdateProductRequest request) {
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found"));
        if (request.name() != null && !request.name().isBlank()) {
            product.setName(request.name().trim());
        }
        if (request.category() != null && !request.category().isBlank()) {
            product.setCategory(request.category().trim());
        }
        if (request.unitPrice() != null) {
            product.setUnitPrice(request.unitPrice());
        }
        if (request.stockQuantity() != null) {
            product.setStockQuantity(request.stockQuantity());
        }
        if (request.active() != null) {
            product.setActive(request.active());
        }

        Product saved = productRepository.save(product);
        auditLogService.recordAllowed("PRODUCT_UPDATED", "Product", saved.getId().toString(),
                "Updated product " + saved.getSku());
        return toDto(saved);
    }

    private ProductDto toDto(Product p) {
        return new ProductDto(
                p.getId(),
                p.getSku(),
                p.getName(),
                p.getCategory(),
                p.getUnitPrice(),
                p.getStockQuantity(),
                p.isActive()
        );
    }

    public record ProductDto(
            UUID id,
            String sku,
            String name,
            String category,
            BigDecimal unitPrice,
            Integer stockQuantity,
            boolean active
    ) {
    }

    public record CreateProductRequest(
            @NotBlank(message = "SKU is required") String sku,
            @NotBlank(message = "Name is required") String name,
            @NotBlank(message = "Category is required") String category,
            @NotNull(message = "Unit price is required") @DecimalMin("1000.0") BigDecimal unitPrice,
            @NotNull(message = "Stock is required") @Min(0) Integer stockQuantity
    ) {
    }

    public record UpdateProductRequest(
            String name,
            String category,
            @DecimalMin("1000.0") BigDecimal unitPrice,
            @Min(0) Integer stockQuantity,
            Boolean active
    ) {
    }
}
