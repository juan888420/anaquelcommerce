package com.anaquelcommerce.catalog;

public class ProductNotFoundException extends RuntimeException {

	private final String slug;

	public ProductNotFoundException(String slug) {
		super("No product exists with slug '" + slug + "'.");
		this.slug = slug;
	}

	public String getSlug() {
		return slug;
	}

}
