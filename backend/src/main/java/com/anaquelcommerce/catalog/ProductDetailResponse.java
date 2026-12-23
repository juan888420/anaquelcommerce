package com.anaquelcommerce.catalog;

import java.math.BigDecimal;

public record ProductDetailResponse(Long id, String name, String slug, String description, BigDecimal price,
		String imageUrl, CategoryResponse category) {

	static ProductDetailResponse from(Product product) {
		return new ProductDetailResponse(product.getId(), product.getName(), product.getSlug(),
				product.getDescription(), product.getPrice(), product.getImageUrl(),
				CategoryResponse.from(product.getCategory()));
	}

}
