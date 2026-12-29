package com.anaquelcommerce.catalog;

import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/categories")
public class CategoryController {

	private final CatalogService catalogService;

	public CategoryController(CatalogService catalogService) {
		this.catalogService = catalogService;
	}

	// Not paginated: the category list is short and grows slowly.
	@GetMapping
	public List<CategoryResponse> list() {
		return catalogService.listCategories();
	}

}
