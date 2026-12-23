package com.anaquelcommerce.catalog;

import java.util.Locale;

import org.springframework.data.jpa.domain.Specification;

/**
 * Composable filters for product queries. Each method returns one predicate; callers combine only
 * the filters that are present.
 */
final class ProductSpecifications {

	private static final char LIKE_ESCAPE = '\\';

	private ProductSpecifications() {
	}

	/**
	 * Case-insensitive substring match on name or description. LIKE wildcards in {@code text} are
	 * matched literally, so "%" does not match every product.
	 */
	static Specification<Product> textContains(String text) {
		// Lowercased in Java and passed as a String so Hibernate binds it as a parameter
		// (cb.literal would inline it into the SQL). Matches PostgreSQL lower() on a UTF-8 locale.
		String pattern = "%" + escapeLikeWildcards(text.toLowerCase(Locale.ROOT)) + "%";
		return (root, query, cb) -> cb.or(
				cb.like(cb.lower(root.get("name")), pattern, LIKE_ESCAPE),
				cb.like(cb.lower(root.get("description")), pattern, LIKE_ESCAPE));
	}

	static Specification<Product> inCategory(String categorySlug) {
		return (root, query, cb) -> cb.equal(root.get("category").get("slug"), categorySlug);
	}

	// The escape character itself goes first; otherwise the backslashes added below would be doubled.
	private static String escapeLikeWildcards(String text) {
		return text.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_");
	}

}
