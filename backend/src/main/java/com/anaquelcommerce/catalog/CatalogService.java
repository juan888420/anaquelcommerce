package com.anaquelcommerce.catalog;

import java.util.List;

import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.anaquelcommerce.shared.web.PageResponse;

/**
 * Entry point of the catalog module: other modules use this service, never its repositories.
 * Entities are converted to DTOs inside the read-only transaction, so no LAZY proxy escapes it.
 */
@Service
@Transactional(readOnly = true)
public class CatalogService {

	// The id breaks ties between equal names: offset pagination needs a total order, or rows can
	// repeat or vanish between pages.
	private static final Sort PRODUCT_ORDER = Sort.by("name", "id");

	private final ProductRepository productRepository;
	private final CategoryRepository categoryRepository;

	public CatalogService(ProductRepository productRepository, CategoryRepository categoryRepository) {
		this.productRepository = productRepository;
		this.categoryRepository = categoryRepository;
	}

	/**
	 * Lists products a page at a time. A null or blank {@code text} or {@code categorySlug} means no
	 * filter; an unknown category simply yields an empty page.
	 */
	public PageResponse<ProductSummaryResponse> listProducts(String text, String categorySlug, int page, int size) {
		Specification<Product> filters = Specification.unrestricted();
		if (hasText(text)) {
			filters = filters.and(ProductSpecifications.textContains(text.trim()));
		}
		if (hasText(categorySlug)) {
			filters = filters.and(ProductSpecifications.inCategory(categorySlug.trim()));
		}
		return PageResponse.from(productRepository.findAll(filters, PageRequest.of(page, size, PRODUCT_ORDER))
				.map(ProductSummaryResponse::from));
	}

	public ProductDetailResponse getProduct(String slug) {
		return productRepository.findBySlug(slug)
				.map(ProductDetailResponse::from)
				.orElseThrow(() -> new ProductNotFoundException(slug));
	}

	public List<CategoryResponse> listCategories() {
		return categoryRepository.findAllByOrderByNameAscIdAsc().stream().map(CategoryResponse::from).toList();
	}

	private static boolean hasText(String value) {
		return value != null && !value.isBlank();
	}

}
