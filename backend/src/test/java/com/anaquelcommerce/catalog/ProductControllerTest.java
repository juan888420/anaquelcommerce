package com.anaquelcommerce.catalog;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.util.List;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.assertj.MockMvcTester;
import org.springframework.test.web.servlet.assertj.MvcTestResult;
import org.springframework.transaction.CannotCreateTransactionException;

import com.anaquelcommerce.shared.web.PageResponse;

// MVC slice: only the web layer starts (controller, GlobalExceptionHandler, WebConfig, Jackson, validation).
// CatalogService is a mock, so there is no database. The CORS origin is set here so the slice does not
// depend on the local .env file.
@WebMvcTest(controllers = ProductController.class, properties = "app.cors.allowed-origins=http://localhost:4200")
class ProductControllerTest {

	private static final CategoryResponse BOOKS = new CategoryResponse(1L, "Libros", "libros");

	private final MockMvcTester mvc;

	@MockitoBean
	private CatalogService catalogService;

	@Autowired
	ProductControllerTest(MockMvcTester mvc) {
		this.mvc = mvc;
	}

	@Test
	void listUsesDefaultsWhenParametersAreMissing() {
		when(catalogService.listProducts(any(), any(), anyInt(), anyInt())).thenReturn(emptyPage());

		assertThat(mvc.get().uri("/api/products")).hasStatusOk();

		verify(catalogService).listProducts(null, null, 0, 12);
	}

	@Test
	void listPassesFiltersAndPagingToService() {
		when(catalogService.listProducts(any(), any(), anyInt(), anyInt())).thenReturn(emptyPage());

		assertThat(mvc.get().uri("/api/products?q=java&category=libros&page=2&size=5")).hasStatusOk();

		verify(catalogService).listProducts("java", "libros", 2, 5);
	}

	@Test
	void listReturnsPageResponseJson() {
		ProductSummaryResponse product = new ProductSummaryResponse(7L, "Clean Code", "clean-code",
				new BigDecimal("39.50"), null, BOOKS);
		when(catalogService.listProducts(any(), any(), anyInt(), anyInt()))
				.thenReturn(new PageResponse<>(List.of(product), 0, 12, 1, 1));

		// exchange() performs the request once; asserting on the request builder would re-send it per assertion.
		MvcTestResult result = mvc.get().uri("/api/products").exchange();

		assertThat(result).hasStatusOk().hasContentType(MediaType.APPLICATION_JSON);
		assertThat(result).bodyJson().isLenientlyEqualTo("""
				{
				  "content": [
				    {
				      "id": 7, "name": "Clean Code", "slug": "clean-code", "price": 39.50, "imageUrl": null,
				      "category": { "id": 1, "name": "Libros", "slug": "libros" }
				    }
				  ],
				  "page": 0, "size": 12, "totalElements": 1, "totalPages": 1
				}
				""");
		assertThat(result).bodyJson().doesNotHavePath("$.content[0].description");
		// BigDecimal keeps its scale: the frontend receives 39.50, not 39.5.
		assertThat(result).bodyText().contains("\"price\":39.50");
	}

	@Test
	void listAcceptsMaximumPageSize() {
		when(catalogService.listProducts(any(), any(), anyInt(), anyInt())).thenReturn(emptyPage());

		assertThat(mvc.get().uri("/api/products?size=50")).hasStatusOk();
	}

	@ParameterizedTest
	@CsvSource({ "size, 0", "size, 51", "page, -1", "page, abc" })
	void listRejectsInvalidPagingWithBadRequest(String parameter, String value) {
		assertThat(mvc.get().uri("/api/products").param(parameter, value))
				.hasStatus(HttpStatus.BAD_REQUEST)
				.hasContentType(MediaType.APPLICATION_PROBLEM_JSON)
				.bodyJson().extractingPath("$.status").isEqualTo(400);

		verifyNoInteractions(catalogService);
	}

	@Test
	void listRejectsTooLongSearchTextWithBadRequest() {
		assertThat(mvc.get().uri("/api/products").param("q", "a".repeat(101)))
				.hasStatus(HttpStatus.BAD_REQUEST)
				.hasContentType(MediaType.APPLICATION_PROBLEM_JSON);

		verifyNoInteractions(catalogService);
	}

	@Test
	void getReturnsProductDetail() {
		when(catalogService.getProduct("clean-code")).thenReturn(new ProductDetailResponse(7L, "Clean Code",
				"clean-code", "Robert C. Martin", new BigDecimal("39.50"), null, BOOKS));

		assertThat(mvc.get().uri("/api/products/clean-code"))
				.hasStatusOk()
				.bodyJson().isLenientlyEqualTo("""
						{
						  "id": 7, "name": "Clean Code", "slug": "clean-code", "description": "Robert C. Martin",
						  "price": 39.50, "imageUrl": null,
						  "category": { "id": 1, "name": "Libros", "slug": "libros" }
						}
						""");
	}

	@Test
	void getUnknownProductReturnsNotFoundProblem() {
		when(catalogService.getProduct("missing")).thenThrow(new ProductNotFoundException("missing"));

		assertThat(mvc.get().uri("/api/products/missing"))
				.hasStatus(HttpStatus.NOT_FOUND)
				.hasContentType(MediaType.APPLICATION_PROBLEM_JSON)
				.bodyJson().isLenientlyEqualTo("""
						{
						  "status": 404,
						  "title": "Product not found",
						  "detail": "No product exists with slug 'missing'."
						}
						""");
	}

	// With the database down, @Transactional fails while opening the transaction, before any query runs.
	@Test
	void listReturnsServiceUnavailableWhenTransactionCannotBeOpened() {
		when(catalogService.listProducts(any(), any(), anyInt(), anyInt()))
				.thenThrow(new CannotCreateTransactionException("internal connection details"));

		MvcTestResult result = mvc.get().uri("/api/products").exchange();

		assertThat(result)
				.hasStatus(HttpStatus.SERVICE_UNAVAILABLE)
				.hasContentType(MediaType.APPLICATION_PROBLEM_JSON)
				.bodyJson().extractingPath("$.title").isEqualTo("Database unavailable");
		assertThat(result).bodyText().doesNotContain("internal connection details");
	}

	@Test
	void listReturnsInternalServerErrorForUnexpectedFailures() {
		when(catalogService.listProducts(any(), any(), anyInt(), anyInt()))
				.thenThrow(new IllegalStateException("internal failure details"));

		MvcTestResult result = mvc.get().uri("/api/products").exchange();

		assertThat(result)
				.hasStatus(HttpStatus.INTERNAL_SERVER_ERROR)
				.hasContentType(MediaType.APPLICATION_PROBLEM_JSON)
				.bodyJson().extractingPath("$.detail").isEqualTo("An unexpected error occurred.");
		assertThat(result).bodyText().doesNotContain("internal failure details");
	}

	private static PageResponse<ProductSummaryResponse> emptyPage() {
		return new PageResponse<>(List.of(), 0, 12, 0, 0);
	}

}
