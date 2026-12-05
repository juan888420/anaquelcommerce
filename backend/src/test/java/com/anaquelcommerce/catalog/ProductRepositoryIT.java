package com.anaquelcommerce.catalog;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.math.BigDecimal;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.boot.jdbc.test.autoconfigure.AutoConfigureTestDatabase;
import org.springframework.dao.DataIntegrityViolationException;

import jakarta.persistence.EntityManager;

// Runs against the real PostgreSQL (no embedded replacement): the schema comes from the Flyway migrations.
// Each test runs in a transaction that is rolled back afterwards.
@DataJpaTest
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
class ProductRepositoryIT {

	private final ProductRepository productRepository;
	private final CategoryRepository categoryRepository;
	private final EntityManager entityManager;

	@Autowired
	ProductRepositoryIT(ProductRepository productRepository, CategoryRepository categoryRepository,
			EntityManager entityManager) {
		this.productRepository = productRepository;
		this.categoryRepository = categoryRepository;
		this.entityManager = entityManager;
	}

	@Test
	void savesAndReloadsProductWithItsCategory() {
		Category category = categoryRepository.save(new Category("Libros", "libros-it"));
		Product saved = productRepository.save(new Product("Clean Code", "clean-code-it", "Robert C. Martin",
				new BigDecimal("19.9"), null, category));

		// Without clear(), findById would return the cached instance instead of reading the row.
		entityManager.flush();
		entityManager.clear();

		Product reloaded = productRepository.findById(saved.getId()).orElseThrow();
		assertThat(reloaded.getName()).isEqualTo("Clean Code");
		assertThat(reloaded.getPrice()).isEqualTo(new BigDecimal("19.90"));
		assertThat(reloaded.getCreatedAt()).isNotNull();
		assertThat(reloaded.getCategory().getSlug()).isEqualTo("libros-it");
	}

	@Test
	void rejectsDuplicateProductSlug() {
		Category category = categoryRepository.save(new Category("Libros", "libros-it"));
		productRepository.saveAndFlush(product("duplicated-it", new BigDecimal("10.00"), category));

		assertThatThrownBy(
				() -> productRepository.saveAndFlush(product("duplicated-it", new BigDecimal("12.00"), category)))
			.isInstanceOf(DataIntegrityViolationException.class)
			.rootCause()
			.hasMessageContaining("uk_product_slug");
	}

	@Test
	void rejectsNegativePrice() {
		Category category = categoryRepository.save(new Category("Libros", "libros-it"));

		assertThatThrownBy(
				() -> productRepository.saveAndFlush(product("negative-it", new BigDecimal("-0.01"), category)))
			.isInstanceOf(DataIntegrityViolationException.class)
			.rootCause()
			.hasMessageContaining("ck_product_price_non_negative");
	}

	// Hibernate rejects it before sending any SQL (optional = false); the NOT NULL column is a second safety net.
	@Test
	void rejectsProductWithoutCategory() {
		assertThatThrownBy(() -> productRepository.saveAndFlush(product("orphan-it", new BigDecimal("5.00"), null)))
			.isInstanceOf(DataIntegrityViolationException.class);
	}

	private static Product product(String slug, BigDecimal price, Category category) {
		return new Product("Producto " + slug, slug, null, price, null, category);
	}

}
