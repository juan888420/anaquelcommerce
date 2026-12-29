package com.anaquelcommerce.catalog;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.anaquelcommerce.shared.web.PageResponse;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Size;

// Constraints on parameters trigger Spring MVC's built-in method validation: a violation becomes a
// HandlerMethodValidationException, rendered as a 400 ProblemDetail by the base exception handler.
// Do not add @Validated to the class: AOP validation would throw ConstraintViolationException instead (500).
@RestController
@RequestMapping("/api/products")
public class ProductController {

	private final CatalogService catalogService;

	public ProductController(CatalogService catalogService) {
		this.catalogService = catalogService;
	}

	@GetMapping
	public PageResponse<ProductSummaryResponse> list(
			@RequestParam(defaultValue = "0") @Min(0) int page,
			@RequestParam(defaultValue = "12") @Min(1) @Max(50) int size,
			@RequestParam(required = false) @Size(max = 100) String q,
			@RequestParam(required = false) String category) {
		return catalogService.listProducts(q, category, page, size);
	}

	@GetMapping("/{slug}")
	public ProductDetailResponse get(@PathVariable String slug) {
		return catalogService.getProduct(slug);
	}

}
