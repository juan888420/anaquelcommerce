package com.anaquelcommerce;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
public class AnaquelcommerceApplication {

	// Boot leaves unresolved ${...} placeholders as literal text when binding properties,
	// so missing config would only surface later as a confusing error. Fail at startup instead.
	private static final String[] REQUIRED_PROPERTIES = { "DB_URL", "DB_USERNAME", "DB_PASSWORD",
			"CORS_ALLOWED_ORIGINS" };

	public static void main(String[] args) {
		SpringApplication application = new SpringApplication(AnaquelcommerceApplication.class);
		application.addInitializers(context -> context.getEnvironment().setRequiredProperties(REQUIRED_PROPERTIES));
		application.run(args);
	}

}
