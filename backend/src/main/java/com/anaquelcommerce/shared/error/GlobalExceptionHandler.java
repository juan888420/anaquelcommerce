package com.anaquelcommerce.shared.error;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.NestedRuntimeException;
import org.springframework.dao.DataAccessException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.transaction.CannotCreateTransactionException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.servlet.mvc.method.annotation.ResponseEntityExceptionHandler;

import com.anaquelcommerce.catalog.ProductNotFoundException;

/**
 * Maps every error to an RFC 9457 ProblemDetail. Standard Spring MVC errors (404, 405, 400...)
 * are handled by the base class; internal details are logged, never returned.
 */
@RestControllerAdvice
public class GlobalExceptionHandler extends ResponseEntityExceptionHandler {

	private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

	// Expected client error, not a failure: nothing to log. The slug in the detail is safe to echo.
	@ExceptionHandler(ProductNotFoundException.class)
	public ProblemDetail handleProductNotFound(ProductNotFoundException ex) {
		ProblemDetail problem = ProblemDetail.forStatusAndDetail(HttpStatus.NOT_FOUND, ex.getMessage());
		problem.setTitle("Product not found");
		return problem;
	}

	// @Transactional methods ask for the connection before running any query, so a database that is down
	// surfaces there as CannotCreateTransactionException, which is not a DataAccessException.
	@ExceptionHandler({ DataAccessException.class, CannotCreateTransactionException.class })
	public ProblemDetail handleDatabaseUnavailable(NestedRuntimeException ex) {
		log.error("Database access failed", ex);
		ProblemDetail problem = ProblemDetail.forStatusAndDetail(HttpStatus.SERVICE_UNAVAILABLE,
				"The database is not reachable. Try again later.");
		problem.setTitle("Database unavailable");
		return problem;
	}

	@ExceptionHandler(Exception.class)
	public ProblemDetail handleUnexpected(Exception ex) {
		log.error("Unhandled exception", ex);
		return ProblemDetail.forStatusAndDetail(HttpStatus.INTERNAL_SERVER_ERROR, "An unexpected error occurred.");
	}

}
