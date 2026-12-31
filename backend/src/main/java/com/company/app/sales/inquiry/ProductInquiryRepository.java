package com.company.app.sales.inquiry;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface ProductInquiryRepository extends JpaRepository<ProductInquiry, UUID> {
    List<ProductInquiry> findAllByOrderByCreatedAtDesc();
}
