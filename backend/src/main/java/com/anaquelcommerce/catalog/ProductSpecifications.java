package com.anaquelcommerce.catalog;

import org.hibernate.query.criteria.HibernateCriteriaBuilder;
import org.springframework.data.jpa.domain.Specification;

import jakarta.persistence.criteria.CriteriaBuilder;
import jakarta.persistence.criteria.Expression;

/**
 * Composable filters for product queries. Each method returns one predicate; callers combine only
 * the filters that are present.
 */
final class ProductSpecifications {

	private ProductSpecifications() {
	}

	/**
	 * Substring match on name or description, ignoring case and accents (so "ñ" equals "n"). The text is
	 * matched literally: there are no wildcards.
	 */
	static Specification<Product> textContains(String text) {
		return (root, query, cb) -> {
			// value() binds the text as a SQL parameter; the standard cb.literal() would inline it into the SQL.
			Expression<String> search = normalized(cb, ((HibernateCriteriaBuilder) cb).value(text));
			return cb.or(
					cb.greaterThan(cb.locate(normalized(cb, root.get("name")), search), 0),
					cb.greaterThan(cb.locate(normalized(cb, root.get("description")), search), 0));
		};
	}

	static Specification<Product> inCategory(String categorySlug) {
		return (root, query, cb) -> cb.equal(root.get("category").get("slug"), categorySlug);
	}

	// Both sides go through the same PostgreSQL functions, so they always follow the same rules.
	private static Expression<String> normalized(CriteriaBuilder cb, Expression<String> value) {
		return cb.lower(cb.function("unaccent", String.class, value));
	}

}
