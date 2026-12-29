package com.anaquelcommerce.catalog;

import static org.assertj.core.api.Assertions.assertThat;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

import org.hibernate.Hibernate;
import org.hibernate.SessionFactory;
import org.hibernate.stat.Statistics;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.boot.jdbc.test.autoconfigure.AutoConfigureTestDatabase;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;

import jakarta.persistence.EntityManager;

// Runs against the real PostgreSQL, which also holds the dev seed: test data uses "-it" slugs and the
// token "xyzit" (absent from the seed), so assertions never depend on how many other rows exist.
// Statistics are enabled only for this class, to count the SQL statements a page query issues.
@DataJpaTest(properties = "spring.jpa.properties.hibernate.generate_statistics=true")
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
class ProductSpecificationsIT {

	private static final Sort NAME_THEN_ID = Sort.by("name", "id");

	private final ProductRepository productRepository;
	private final CategoryRepository categoryRepository;
	private final EntityManager entityManager;

	@Autowired
	ProductSpecificationsIT(ProductRepository productRepository, CategoryRepository categoryRepository,
			EntityManager entityManager) {
		this.productRepository = productRepository;
		this.categoryRepository = categoryRepository;
		this.entityManager = entityManager;
	}

	// Names are ASCII so the expected order does not depend on the database collation.
	// Saved in this order, so lamp-1-it gets a lower id than lamp-2-it.
	@BeforeEach
	void createProducts() {
		Category categoryA = categoryRepository.save(new Category("Category A", "cat-a-it"));
		Category categoryB = categoryRepository.save(new Category("Category B", "cat-b-it"));
		saveProduct("Desk", "desk-it", "Oak desk xyzit", categoryB);
		saveProduct("Lamp xyzit", "lamp-1-it", "Reading lamp", categoryA);
		saveProduct("Lamp xyzit", "lamp-2-it", "Desk lamp", categoryA);
		saveProduct("Offer 50% xyzit", "offer-it", "Discounted item", categoryA);
		saveProduct("Under_score xyzit", "underscore-it", null, categoryB);
		saveProduct("O'Brien guide", "quote-it", null, categoryA);

		// Forces reads to come from SQL: otherwise queries would return the instances cached in the
		// persistence context, whose categories are already loaded.
		entityManager.flush();
		entityManager.clear();
	}

	@Test
	void textContainsMatchesNameOrDescriptionIgnoringCase() {
		List<Product> products = productRepository.findAll(ProductSpecifications.textContains("XYZIT"));

		assertThat(products).extracting(Product::getSlug)
				.containsExactlyInAnyOrder("desk-it", "lamp-1-it", "lamp-2-it", "offer-it", "underscore-it");
	}

	// Accents are ignored on both sides: in the search text and in the stored name and description.
	@ParameterizedTest
	@CsvSource({
			"cancion acustica zqit, accent-name-it",
			"CANCIÓN ACÚSTICA ZQIT, accent-name-it",
			"cancio\u0301n acu\u0301stica zqit, accent-name-it", // decomposed: letter plus combining accent
			"muneca zqit, accent-description-it",
			"muñeca zqit, accent-description-it",
			"óak désk xyzit, desk-it" })
	void textContainsIgnoresAccents(String text, String expectedSlug) {
		Category category = categoryRepository.save(new Category("Category C", "cat-c-it"));
		saveProduct("Canción acústica zqit", "accent-name-it", null, category);
		saveProduct("Support", "accent-description-it", "Para la MUÑECA zqit", category);

		List<Product> products = productRepository.findAll(ProductSpecifications.textContains(text));

		assertThat(products).extracting(Product::getSlug).containsExactly(expectedSlug);
	}

	// unaccent turns the full-width percent sign into "%", which must not act as a wildcard.
	@Test
	void textContainsMatchesFullWidthPercentSignLiterally() {
		List<Product> products = productRepository.findAll(ProductSpecifications.textContains("％"));

		assertThat(products).extracting(Product::getSlug).contains("offer-it").doesNotContain("desk-it");
	}

	@Test
	void textContainsMatchesPercentSignLiterally() {
		List<Product> products = productRepository.findAll(ProductSpecifications.textContains("%"));

		assertThat(products).extracting(Product::getSlug).contains("offer-it").doesNotContain("desk-it");
		assertThat(products).allSatisfy(product -> assertThat(textOf(product)).contains("%"));
	}

	@Test
	void textContainsMatchesUnderscoreLiterally() {
		List<Product> products = productRepository.findAll(ProductSpecifications.textContains("_"));

		assertThat(products).extracting(Product::getSlug).contains("underscore-it").doesNotContain("desk-it");
		assertThat(products).allSatisfy(product -> assertThat(textOf(product)).contains("_"));
	}

	@Test
	void textContainsHandlesQuotesInTheSearchText() {
		List<Product> products = productRepository.findAll(ProductSpecifications.textContains("o'brien"));

		assertThat(products).extracting(Product::getSlug).containsExactly("quote-it");
	}

	@Test
	void textContainsMatchesBackslashLiterally() {
		saveProduct("Back\\slash zqit", "backslash-it", null,
				categoryRepository.save(new Category("Category C", "cat-c-it")));

		List<Product> products = productRepository.findAll(ProductSpecifications.textContains("k\\s"));

		assertThat(products).extracting(Product::getSlug).containsExactly("backslash-it");
	}

	@Test
	void inCategoryReturnsOnlyProductsOfThatCategory() {
		List<Product> products = productRepository.findAll(ProductSpecifications.inCategory("cat-b-it"));

		assertThat(products).extracting(Product::getSlug).containsExactlyInAnyOrder("desk-it", "underscore-it");
	}

	@Test
	void inCategoryWithUnknownSlugReturnsEmptyPage() {
		Page<Product> page = productRepository.findAll(ProductSpecifications.inCategory("no-such-category-it"),
				PageRequest.of(0, 12, NAME_THEN_ID));

		assertThat(page.getContent()).isEmpty();
		assertThat(page.getTotalElements()).isZero();
	}

	@Test
	void combinedFiltersApplyBoth() {
		List<Product> products = productRepository.findAll(
				ProductSpecifications.textContains("lamp").and(ProductSpecifications.inCategory("cat-a-it")));

		assertThat(products).extracting(Product::getSlug).containsExactlyInAnyOrder("lamp-1-it", "lamp-2-it");
	}

	@Test
	void pagesFollowNameThenIdWithoutDuplicatesOrGaps() {
		List<String> slugs = new ArrayList<>();
		for (int pageNumber = 0; pageNumber < 3; pageNumber++) {
			Page<Product> page = productRepository.findAll(ProductSpecifications.textContains("xyzit"),
					PageRequest.of(pageNumber, 2, NAME_THEN_ID));
			page.forEach(product -> slugs.add(product.getSlug()));
		}

		// The two "Lamp xyzit" rows tie on name: the id decides, so lamp-1-it always comes first.
		assertThat(slugs).containsExactly("desk-it", "lamp-1-it", "lamp-2-it", "offer-it", "underscore-it");
	}

	@Test
	void findBySlugLoadsCategoryInTheSameQuery() {
		Product product = productRepository.findBySlug("desk-it").orElseThrow();

		assertThat(Hibernate.isInitialized(product.getCategory())).isTrue();
		assertThat(product.getCategory().getSlug()).isEqualTo("cat-b-it");
	}

	@Test
	void findBySlugWithUnknownSlugReturnsEmpty() {
		assertThat(productRepository.findBySlug("no-such-product-it")).isEmpty();
	}

	@Test
	void fullPageIssuesDataAndCountQueriesOnlyEvenWhenReadingCategories() {
		Statistics statistics = entityManager.getEntityManagerFactory()
				.unwrap(SessionFactory.class)
				.getStatistics();
		statistics.clear();

		// 5 matches, page size 4: the page is full, so Spring Data must run the count query too.
		// The first 4 products span both categories, so an N+1 would add one query per category.
		Page<Product> page = productRepository.findAll(ProductSpecifications.textContains("xyzit"),
				PageRequest.of(0, 4, NAME_THEN_ID));

		assertThat(page.getTotalElements()).isEqualTo(5);
		assertThat(page.getContent()).hasSize(4);
		assertThat(statistics.getPrepareStatementCount()).as("page + count queries").isEqualTo(2);

		page.forEach(product -> product.getCategory().getName());

		assertThat(page.getContent()).allSatisfy(
				product -> assertThat(Hibernate.isInitialized(product.getCategory())).isTrue());
		assertThat(statistics.getPrepareStatementCount()).as("no extra queries for categories").isEqualTo(2);
	}

	private void saveProduct(String name, String slug, String description, Category category) {
		productRepository.save(new Product(name, slug, description, new BigDecimal("10.00"), null, category));
	}

	private static String textOf(Product product) {
		return product.getName() + " " + product.getDescription();
	}

}
