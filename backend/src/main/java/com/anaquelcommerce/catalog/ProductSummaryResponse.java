package com.anaquelcommerce.catalog;

import java.math.BigDecimal;

// List item: no description, to keep catalog pages light.
public record ProductSummaryResponse(Long id, String name, String slug, BigDecimal price, String imageUrl,
		CategoryResponse category) {

	static ProductSummaryResponse from(Product product) {
		return new ProductSummaryResponse(product.getId(), product.getName(), product.getSlug(),
				product.getPrice(), product.getImageUrl(), CategoryResponse.from(product.getCategory()));
	}

}
