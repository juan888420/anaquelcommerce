package com.anaquelcommerce.health;

import java.time.OffsetDateTime;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class HealthRepository {

	// Every value comes from the PostgreSQL server; pg_postmaster_start_time() changes on each restart.
	private static final String DATABASE_INFO_SQL = """
			SELECT current_database() AS name,
			       version() AS version,
			       now() AS server_time,
			       pg_postmaster_start_time() AS started_at
			""";

	private final JdbcTemplate jdbcTemplate;

	public HealthRepository(JdbcTemplate jdbcTemplate) {
		this.jdbcTemplate = jdbcTemplate;
	}

	public DatabaseInfo fetchDatabaseInfo() {
		return jdbcTemplate.queryForObject(DATABASE_INFO_SQL, (rs, rowNum) -> new DatabaseInfo(
				rs.getString("name"),
				rs.getString("version"),
				rs.getObject("server_time", OffsetDateTime.class),
				rs.getObject("started_at", OffsetDateTime.class)));
	}

}
