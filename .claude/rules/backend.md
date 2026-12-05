---
paths:
  - "backend/**"
---

# Convenciones del backend

Estructura, capas y límites entre módulos: `docs/architecture.md`. Aquí solo cómo se escribe el código.

## Código

- Spring Boot 4 y Java 21: consulta la documentación de Boot 4, no la de 3.x (diferencias en ADR 0004).
- Inyección por constructor con campos `private final`; nunca `@Autowired` en campos.
- DTOs y propiedades de configuración como `record` (p. ej. `HealthResponse`); configuración propia con
  `@ConfigurationProperties` (ver `shared.config.CorsProperties`), no con `@Value`.
- SQL en text blocks (`"""`) cuando se use `JdbcTemplate`.
- Logs con SLF4J (`LoggerFactory.getLogger`).
- Indentación con tabuladores, como el código existente.

## Configuración

- Variable de entorno obligatoria nueva: añádela a `REQUIRED_PROPERTIES` en
  `AnaquelcommerceApplication` y a `.env.example`. Nunca un valor por defecto para secretos.

## Errores

- No captures excepciones para construir respuestas HTTP: deja que lleguen a `GlobalExceptionHandler`.
- Excepción de dominio nueva → nuevo `@ExceptionHandler` en ese handler que devuelva `ProblemDetail`,
  con un `detail` seguro para el cliente (la causa va al log).

## Migraciones (Flyway)

- El esquema solo cambia mediante migraciones versionadas `V<n>__<descripcion>.sql`.
- Una migración ya commiteada no se modifica nunca: cualquier cambio es una migración nueva.

## Tests

- El sufijo decide cuándo se ejecuta un test (tabla en `docs/architecture.md`): un test que necesita
  PostgreSQL debe llamarse `*IT`. Si se llama `*Test`, rompe `./mvnw verify` en una máquina sin Docker.
