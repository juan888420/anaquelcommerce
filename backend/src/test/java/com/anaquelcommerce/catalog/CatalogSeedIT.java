package com.anaquelcommerce.catalog;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;
import java.util.Map;

import javax.sql.DataSource;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.boot.jdbc.test.autoconfigure.AutoConfigureTestDatabase;
import org.springframework.core.env.Environment;
import org.springframework.core.io.ClassPathResource;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.init.ResourceDatabasePopulator;
import org.springframework.test.context.ActiveProfiles;

// The seed is only on Flyway's locations in the dev profile, so it is activated explicitly
// instead of relying on spring.profiles.default.
// Each test runs in a transaction that is rolled back, so re-running or altering the seed here leaves no trace.
@DataJpaTest
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
@ActiveProfiles("dev")
class CatalogSeedIT {

	private static final List<String> SEED_CATEGORY_SLUGS = List.of("libros", "hogar-y-cocina", "papeleria",
			"electronica", "deportes");

	private static final String PRODUCT_ROW_SQL = """
			SELECT p.id, p.name, p.description, p.price, p.image_url, p.created_at, c.slug AS category_slug
			FROM product p
			JOIN category c ON c.id = p.category_id
			WHERE p.slug = ?
			""";

	private final JdbcTemplate jdbcTemplate;
	private final DataSource dataSource;
	private final Environment environment;

	@Autowired
	CatalogSeedIT(JdbcTemplate jdbcTemplate, DataSource dataSource, Environment environment) {
		this.jdbcTemplate = jdbcTemplate;
		this.dataSource = dataSource;
		this.environment = environment;
	}

	@Test
	void devProfileAppliesSeedThroughFlyway() {
		assertThat(environment.getActiveProfiles()).contains("dev");

		Boolean lastRunSucceeded = jdbcTemplate.queryForObject("""
				SELECT success FROM flyway_schema_history
				WHERE version IS NULL AND description = 'seed catalog'
				ORDER BY installed_rank DESC
				LIMIT 1
				""", Boolean.class);
		assertThat(lastRunSucceeded).isTrue();

		List<String> categorySlugs = jdbcTemplate.queryForList("SELECT slug FROM category", String.class);
		assertThat(categorySlugs).containsAll(SEED_CATEGORY_SLUGS);

		assertThat(productRow("cafetera-italiana-6-tazas")).containsEntry("category_slug", "hogar-y-cocina");
	}

	@Test
	void reapplyingSeedCreatesNoDuplicates() {
		long categoriesBefore = count("category");
		long productsBefore = count("product");

		reapplySeed();
		reapplySeed();

		assertThat(count("category")).isEqualTo(categoriesBefore);
		assertThat(count("product")).isEqualTo(productsBefore);
	}

	@Test
	void reapplyingSeedRestoresModifiedSeedRows() {
		Map<String, Object> productBefore = productRow("cafetera-italiana-6-tazas");
		String categoryNameBefore = categoryName("hogar-y-cocina");

		jdbcTemplate.update("""
				UPDATE product
				SET name = 'Edited', description = 'Edited', price = 0.01, image_url = 'edited.png',
				    category_id = (SELECT id FROM category WHERE slug = 'libros')
				WHERE slug = 'cafetera-italiana-6-tazas'
				""");
		jdbcTemplate.update("UPDATE category SET name = 'Edited' WHERE slug = 'hogar-y-cocina'");

		reapplySeed();

		// Same id and created_at: the conflicting row was updated in place, not deleted and re-inserted.
		assertThat(productRow("cafetera-italiana-6-tazas")).isEqualTo(productBefore);
		assertThat(categoryName("hogar-y-cocina")).isEqualTo(categoryNameBefore);
	}

	// Runs the script inside the test transaction, as Flyway would when its checksum changes.
	private void reapplySeed() {
		new ResourceDatabasePopulator(new ClassPathResource("db/seed/R__seed_catalog.sql")).execute(dataSource);
	}

	private Map<String, Object> productRow(String slug) {
		return jdbcTemplate.queryForMap(PRODUCT_ROW_SQL, slug);
	}

	private String categoryName(String slug) {
		return jdbcTemplate.queryForObject("SELECT name FROM category WHERE slug = ?", String.class, slug);
	}

	private long count(String table) {
		return jdbcTemplate.queryForObject("SELECT count(*) FROM " + table, Long.class);
	}

}
