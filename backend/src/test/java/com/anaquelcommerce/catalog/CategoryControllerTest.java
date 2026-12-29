package com.anaquelcommerce.catalog;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;

import java.util.List;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.assertj.MockMvcTester;

// MVC slice with a mocked CatalogService; see ProductControllerTest for why the CORS origin is set.
@WebMvcTest(controllers = CategoryController.class, properties = "app.cors.allowed-origins=http://localhost:4200")
class CategoryControllerTest {

	private final MockMvcTester mvc;

	@MockitoBean
	private CatalogService catalogService;

	@Autowired
	CategoryControllerTest(MockMvcTester mvc) {
		this.mvc = mvc;
	}

	@Test
	void listReturnsCategoriesAsPlainArray() {
		when(catalogService.listCategories()).thenReturn(List.of(new CategoryResponse(5L, "Deportes", "deportes"),
				new CategoryResponse(1L, "Libros", "libros")));

		assertThat(mvc.get().uri("/api/categories"))
				.hasStatusOk()
				.hasContentType(MediaType.APPLICATION_JSON)
				.bodyJson().isStrictlyEqualTo("""
						[
						  { "id": 5, "name": "Deportes", "slug": "deportes" },
						  { "id": 1, "name": "Libros", "slug": "libros" }
						]
						""");
	}

	@Test
	void listReturnsEmptyArrayWhenThereAreNoCategories() {
		when(catalogService.listCategories()).thenReturn(List.of());

		assertThat(mvc.get().uri("/api/categories")).hasStatusOk().bodyJson().isStrictlyEqualTo("[]");
	}

}
