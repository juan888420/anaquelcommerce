package com.anaquelcommerce.health;

import org.springframework.stereotype.Service;

@Service
public class HealthService {

	private final HealthRepository healthRepository;

	public HealthService(HealthRepository healthRepository) {
		this.healthRepository = healthRepository;
	}

	// Database failures propagate to GlobalExceptionHandler, which maps them to 503.
	public HealthResponse check() {
		return new HealthResponse("UP", healthRepository.fetchDatabaseInfo());
	}

}
