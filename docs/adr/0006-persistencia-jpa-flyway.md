# ADR 0006: Persistencia con JPA y migraciones Flyway

**Estado:** Aceptado · **Fecha:** 2026-12-10

> El número 0005 está reservado para el ADR del agent harness.

## Contexto

La Fase 1 introduce el catálogo (`Product`, `Category`), el primer dominio con varias tablas relacionadas. Hasta ahora el único acceso a datos es una consulta de `health` con `JdbcTemplate`, y el esquema no existe en ningún archivo versionado. Las Fases 3 y 4 necesitarán escritura con concurrencia (`@Version`) y CRUD, y el esquema tiene que poder reproducirse igual en local, en tests y en Azure (Fase 6).

## Decisión

- **Mapeo:** JPA con Hibernate como implementación, y repositorios de Spring Data JPA (`JpaRepository`).
  - Descartado seguir solo con `JdbcTemplate`: obliga a escribir a mano cada consulta y cada mapeo, y el roadmap fija JPA.
- **Esquema:** solo lo cambian migraciones Flyway versionadas (`backend/src/main/resources/db/migration/V<n>__<descripcion>.sql`). Una migración commiteada no se modifica.
  - Descartado `spring.jpa.hibernate.ddl-auto=update`: no deja historial, no es reproducible y puede alterar tablas de forma inesperada.
- **`spring.jpa.hibernate.ddl-auto=validate`:** Hibernate no crea nada; al arrancar comprueba que las entidades coinciden con las tablas y falla si no.
- **`spring.jpa.open-in-view=false`:** la sesión de Hibernate se cierra al terminar la transacción del servicio. Una carga diferida fuera de ella falla en vez de lanzar consultas ocultas al serializar la respuesta.
- **Relaciones `@ManyToOne` con `FetchType.LAZY`:** cada consulta decide qué relaciones carga, para evitar el problema N+1 por defecto.
- **Claves primarias** `bigint GENERATED ALWAYS AS IDENTITY` con `GenerationType.IDENTITY`. Es lo más simple en PostgreSQL. Su coste es que Hibernate no puede agrupar inserts en lotes, irrelevante para un catálogo de lectura.
- **Restricciones con nombre** (`uk_product_slug`, `fk_product_category`...) para identificarlas en logs y en tests.
- **Tests de persistencia:** `@DataJpaTest` con `@AutoConfigureTestDatabase(replace = NONE)` contra el PostgreSQL real, como tests `*IT`.
  - Descartada una base embebida (H2): no se comporta como PostgreSQL (tipos, restricciones, SQL).
- **Versiones** gestionadas por Spring Boot 4.2.0 (fuente: `spring-boot-dependencies-4.2.0.pom`, consultado el 2026-12-04): Hibernate 7.4.15.Final, Flyway 12.11.0. Dependencias: `spring-boot-starter-data-jpa`, `spring-boot-starter-flyway`, `flyway-database-postgresql` (soporte de PostgreSQL, separado de `flyway-core` desde Flyway 10) y, en test, `spring-boot-starter-data-jpa-test`.

## Consecuencias

- El esquema queda versionado y es idéntico en cualquier entorno; Flyway registra lo aplicado en `flyway_schema_history`.
- Cada arranque y cada test de integración verifica que entidades y tablas coinciden, pero solo en parte: `validate` comprueba que existan las tablas y columnas mapeadas y que sus tipos sean compatibles, y que existan las secuencias mapeadas con el mismo incremento (hoy no hay ninguna: las claves son `IDENTITY`). No comprueba `NOT NULL`, longitud, precisión, escala, claves foráneas ni restricciones `CHECK`, ni tampoco `UNIQUE` ni índices salvo que se activen `hibernate.tooling.schema.unique_key_validation` e `index_validation` (desactivadas por defecto; no las usamos). Esas restricciones las hace cumplir PostgreSQL mediante el esquema, y en este proyecto ese esquema lo establecen las migraciones de Flyway. Los atributos `nullable`, `length` y `unique` de `@Column` no hacen que `validate` compruebe esas restricciones: como Hibernate no genera el DDL, solo documentan (fuente: código de Hibernate 7.4.15, `AbstractSchemaValidator`, `ColumnDefinitions` y `ConstraintValidationType`, consultado el 2026-12-10).
- Con `open-in-view` desactivado, los servicios deben devolver DTOs con todo lo que necesita la respuesta, cargado dentro de la transacción.
- Hay que vigilar las consultas que genera Hibernate (N+1) al listar entidades con relaciones.
- Corregir una migración ya commiteada exige una migración nueva; nunca editar la existente.
- Los tests de persistencia necesitan PostgreSQL levantado hasta que llegue Testcontainers (Fase 3).
