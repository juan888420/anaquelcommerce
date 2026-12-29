package com.anaquelcommerce.catalog;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.assertj.MockMvcTester;
import org.springframework.test.web.servlet.assertj.MvcTestResult;

/**
 * End-to-end through every real layer: controller, transactional service proxy, repository and PostgreSQL.
 * <p>
 * Deliberately NOT {@code @Transactional}: a test transaction would keep the Hibernate session open while
 * the JSON is written and hide a LazyInitializationException that production would throw.
 * <p>
 * Without a test transaction nothing is rolled back, so this test only reads. It relies on the dev seed
 * ({@code db/seed/R__seed_catalog.sql}): if the seed's books or categories change, update the constants below.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("dev")
class CatalogApiIT {

	private static final int SEED_BOOK_COUNT = 6;

	private static final List<String> SEED_CATEGORY_SLUGS_BY_NAME = List.of("deportes", "electronica",
			"hogar-y-cocina", "libros", "papeleria");

	private final MockMvcTester mvc;

	@Autowired
	CatalogApiIT(MockMvcTester mvc) {
		this.mvc = mvc;
	}

	@Test
	void searchWithinCategoryReturnsMatchingProductWithItsCategory() {
		assertThat(mvc.get().uri("/api/products?q=java&category=libros"))
				.hasStatusOk()
				.bodyJson().isLenientlyEqualTo("""
						{
						  "content": [
						    {
						      "slug": "el-arte-de-programar-en-java",
						      "name": "El arte de programar en Java",
						      "price": 159900.00,
						      "category": { "slug": "libros", "name": "Libros" }
						    }
						  ],
						  "page": 0, "size": 12, "totalElements": 1, "totalPages": 1
						}
						""");
	}

	@Test
	void searchIgnoresAccents() {
		assertThat(mvc.get().uri("/api/products?q=introduccion"))
				.hasStatusOk()
				.bodyJson().extractingPath("$.content[*].slug").asArray()
				.containsExactly("introduccion-a-los-algoritmos");
	}

	@Test
	void categoryFilterPaginatesTheSeedBooks() {
		// exchange() performs the request once; asserting on the request builder would re-send it per assertion.
		MvcTestResult result = mvc.get().uri("/api/products?category=libros&size=2").exchange();

		assertThat(result).hasStatusOk();
		assertThat(result).bodyJson().extractingPath("$.content[*].category.slug").asArray()
				.containsExactly("libros", "libros");
		assertThat(result).bodyJson().extractingPath("$.totalElements").isEqualTo(SEED_BOOK_COUNT);
		assertThat(result).bodyJson().extractingPath("$.totalPages").isEqualTo(SEED_BOOK_COUNT / 2);
	}

	// The real total lets the client tell "nothing on this page" from "no results at all".
	@Test
	void pageOutOfRangeReturnsEmptyContentWithTheRealTotal() {
		MvcTestResult result = mvc.get().uri("/api/products?category=libros&page=999").exchange();

		assertThat(result).hasStatusOk();
		assertThat(result).bodyJson().extractingPath("$.content").asArray().isEmpty();
		assertThat(result).bodyJson().extractingPath("$.page").isEqualTo(999);
		assertThat(result).bodyJson().extractingPath("$.totalElements").isEqualTo(SEED_BOOK_COUNT);
	}

	@Test
	void detailReturnsDescriptionAndCategory() {
		assertThat(mvc.get().uri("/api/products/el-arte-de-programar-en-java"))
				.hasStatusOk()
				.bodyJson().isLenientlyEqualTo("""
						{
						  "slug": "el-arte-de-programar-en-java",
						  "description": "Guía práctica de programación orientada a objetos con Java moderno.",
						  "category": { "slug": "libros" }
						}
						""");
	}

	@Test
	void unknownProductReturnsNotFoundProblem() {
		assertThat(mvc.get().uri("/api/products/no-such-product"))
				.hasStatus(HttpStatus.NOT_FOUND)
				.hasContentType(MediaType.APPLICATION_PROBLEM_JSON)
				.bodyJson().extractingPath("$.title").isEqualTo("Product not found");
	}

	@Test
	void categoriesAreListedByName() {
		assertThat(mvc.get().uri("/api/categories"))
				.hasStatusOk()
				.bodyJson().extractingPath("$[*].slug").asArray()
				.containsSubsequence(SEED_CATEGORY_SLUGS_BY_NAME.toArray());
	}

}
