package com.anaquelcommerce.catalog;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

public interface CategoryRepository extends JpaRepository<Category, Long> {

	// Category names are not unique: the id breaks ties so the order is deterministic.
	List<Category> findAllByOrderByNameAscIdAsc();

}
