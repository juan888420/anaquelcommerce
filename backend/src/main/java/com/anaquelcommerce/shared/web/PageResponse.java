package com.anaquelcommerce.shared.web;

import java.util.List;

import org.springframework.data.domain.Page;

/**
 * Paginated JSON contract shared by every list endpoint. It is ours rather than Spring Data's
 * {@code Page} serialization, so a library upgrade cannot change what the frontend receives.
 * {@code page} is zero-based.
 */
public record PageResponse<T>(List<T> content, int page, int size, long totalElements, int totalPages) {

	public static <T> PageResponse<T> from(Page<T> page) {
		return new PageResponse<>(page.getContent(), page.getNumber(), page.getSize(), page.getTotalElements(),
				page.getTotalPages());
	}

}
