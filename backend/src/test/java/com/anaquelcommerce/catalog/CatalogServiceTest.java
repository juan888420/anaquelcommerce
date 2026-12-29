package com.anaquelcommerce.catalog;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.RETURNS_DEEP_STUBS;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

import org.hibernate.query.criteria.HibernateCriteriaBuilder;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.NullAndEmptySource;
import org.junit.jupiter.params.provider.ValueSource;
import org.mockito.ArgumentCaptor;
import org.mockito.Captor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.test.util.ReflectionTestUtils;

import com.anaquelcommerce.shared.web.PageResponse;

import jakarta.persistence.criteria.CriteriaBuilder;
import jakarta.persistence.criteria.CriteriaQuery;
import jakarta.persistence.criteria.Root;

// Unit test: repositories are Mockito mocks, so no Spring context and no database are involved.
// What the filters do in SQL is covered by ProductSpecificationsIT.
@ExtendWith(MockitoExtension.class)
class CatalogServiceTest {

	@Mock
	private ProductRepository productRepository;

	@Mock
	private CategoryRepository categoryRepository;

	@Captor
	private ArgumentCaptor<Specification<Product>> specificationCaptor;

	@Captor
	private ArgumentCaptor<Pageable> pageableCaptor;

	private CatalogService catalogService;

	private Category books;

	@BeforeEach
	void setUp() {
		catalogService = new CatalogService(productRepository, categoryRepository);
		books = withId(new Category("Libros", "libros"), 1L);
	}

	@Test
	void listProductsMapsPageToPageResponse() {
		Product product = withId(new Product("Clean Code", "clean-code", "Robert C. Martin",
				new BigDecimal("39.50"), "https://example.com/clean-code.jpg", books), 7L);
		Page<Product> page = new PageImpl<>(List.of(product), PageRequest.of(1, 2), 5);
		when(productRepository.findAll(any(Specification.class), any(Pageable.class))).thenReturn(page);

		PageResponse<ProductSummaryResponse> response = catalogService.listProducts(null, null, 1, 2);

		assertThat(response.page()).isEqualTo(1);
		assertThat(response.size()).isEqualTo(2);
		assertThat(response.totalElements()).isEqualTo(5);
		assertThat(response.totalPages()).isEqualTo(3);
		assertThat(response.content()).containsExactly(new ProductSummaryResponse(7L, "Clean Code", "clean-code",
				new BigDecimal("39.50"), "https://example.com/clean-code.jpg",
				new CategoryResponse(1L, "Libros", "libros")));
	}

	@Test
	void listProductsRequestsPageSortedByNameThenId() {
		when(productRepository.findAll(any(Specification.class), any(Pageable.class))).thenReturn(Page.empty());

		catalogService.listProducts(null, null, 3, 12);

		verify(productRepository).findAll(specificationCaptor.capture(), pageableCaptor.capture());
		Pageable pageable = pageableCaptor.getValue();
		assertThat(pageable.getPageNumber()).isEqualTo(3);
		assertThat(pageable.getPageSize()).isEqualTo(12);
		assertThat(pageable.getSort()).isEqualTo(Sort.by("name", "id"));
	}

	@ParameterizedTest
	@NullAndEmptySource
	@ValueSource(strings = { "   ", "\t" })
	void listProductsTreatsMissingOrBlankFiltersAsNoFilter(String blank) {
		when(productRepository.findAll(any(Specification.class), any(Pageable.class))).thenReturn(Page.empty());

		catalogService.listProducts(blank, blank, 0, 12);

		verify(productRepository).findAll(specificationCaptor.capture(), any(Pageable.class));
		CriteriaBuilder cb = mock(CriteriaBuilder.class);
		// An unrestricted specification yields no predicate: the query has no WHERE clause.
		assertThat(toPredicate(specificationCaptor.getValue(), cb)).isNull();
		verifyNoInteractions(cb);
	}

	@Test
	void listProductsTrimsFilters() {
		when(productRepository.findAll(any(Specification.class), any(Pageable.class))).thenReturn(Page.empty());

		catalogService.listProducts("  JaVa  ", " libros ", 0, 12);

		verify(productRepository).findAll(specificationCaptor.capture(), any(Pageable.class));
		HibernateCriteriaBuilder cb = mock(HibernateCriteriaBuilder.class);
		toPredicate(specificationCaptor.getValue(), cb);
		// PostgreSQL ignores case and accents, not the service: see ProductSpecificationsIT.
		verify(cb).value("JaVa");
		verify(cb).equal(any(), eq("libros"));
	}

	@Test
	void getProductReturnsDetailWithDescription() {
		Product product = withId(new Product("Clean Code", "clean-code", "Robert C. Martin",
				new BigDecimal("39.50"), null, books), 7L);
		when(productRepository.findBySlug("clean-code")).thenReturn(Optional.of(product));

		ProductDetailResponse response = catalogService.getProduct("clean-code");

		assertThat(response).isEqualTo(new ProductDetailResponse(7L, "Clean Code", "clean-code",
				"Robert C. Martin", new BigDecimal("39.50"), null, new CategoryResponse(1L, "Libros", "libros")));
	}

	@Test
	void getProductWithUnknownSlugThrowsProductNotFound() {
		when(productRepository.findBySlug("missing")).thenReturn(Optional.empty());

		assertThatThrownBy(() -> catalogService.getProduct("missing"))
				.isInstanceOf(ProductNotFoundException.class)
				.hasMessage("No product exists with slug 'missing'.")
				.extracting(exception -> ((ProductNotFoundException) exception).getSlug())
				.isEqualTo("missing");
	}

	@Test
	void listCategoriesMapsInRepositoryOrder() {
		Category sports = withId(new Category("Deportes", "deportes"), 5L);
		when(categoryRepository.findAllByOrderByNameAscIdAsc()).thenReturn(List.of(sports, books));

		assertThat(catalogService.listCategories()).containsExactly(new CategoryResponse(5L, "Deportes", "deportes"),
				new CategoryResponse(1L, "Libros", "libros"));
	}

	// Entities get their id from the database; in a unit test it is set directly instead.
	private static <T> T withId(T entity, Long id) {
		ReflectionTestUtils.setField(entity, "id", id);
		return entity;
	}

	// Runs the specification against mocked Criteria objects; deep stubs let root.get("a").get("b") work.
	@SuppressWarnings("unchecked")
	private static Object toPredicate(Specification<Product> specification, CriteriaBuilder cb) {
		Root<Product> root = mock(Root.class, RETURNS_DEEP_STUBS);
		return specification.toPredicate(root, mock(CriteriaQuery.class), cb);
	}

}
