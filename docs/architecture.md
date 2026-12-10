# Arquitectura de AnaquelCommerce

Describe **cómo es el sistema hoy**. El porqué de cada decisión está en los ADR
(`docs/adr/`); lo que falta por construir, en el [roadmap](roadmap.md).

## Vista general

```
Navegador ──► Angular (:4200) ──HTTP + CORS──► Spring Boot (:8080) ──JDBC──► PostgreSQL (:5433 local)
```

| Pieza | Tecnología | Dónde |
|---|---|---|
| Frontend | Angular 22 + Angular Material | `frontend/` |
| Backend | Java 21 + Spring Boot 4 (Maven) | `backend/` |
| Base de datos | PostgreSQL 17 en Docker | `infra/docker-compose.yml` |

Versiones exactas y cambios de Spring Boot 4 respecto a 3.x: [ADR 0004](adr/0004-versiones-de-la-plataforma.md).

## Backend: monolito modular

Un único proceso y una única base de datos ([ADR 0001](adr/0001-monolito-modular.md)).

- **Módulo = paquete de primer nivel** bajo `com.anaquelcommerce` (hoy: `health`, `catalog`).
- **Código transversal** en `com.anaquelcommerce.shared`: `shared.config` (CORS) y `shared.error` (errores).
- **Capas dentro de cada módulo:** controller (HTTP) → service (lógica de negocio) → repository (acceso a datos).
- **Límite entre módulos:** un módulo no usa el repositorio de otro; si necesita algo, llama a su servicio.
- **Persistencia:** JPA/Hibernate con repositorios de Spring Data JPA (`catalog`); `JdbcTemplate` en `health`.
  El esquema solo cambia con migraciones Flyway en `backend/src/main/resources/db/migration/`; Hibernate
  lo valida al arrancar (`ddl-auto=validate`) y `open-in-view` está desactivado ([ADR 0006](adr/0006-persistencia-jpa-flyway.md)).
- **Datos de ejemplo:** la migración repetible `db/seed/R__seed_catalog.sql` (5 categorías, 30 productos) solo
  está en las ubicaciones de Flyway del perfil `dev` (`application-dev.yml`). Es idempotente: se reaplica al
  cambiar y actualiza por `slug` en vez de duplicar. Quitar una fila del archivo no la borra de la BD.

### Módulos y API

| Módulo | Endpoint | Descripción |
|---|---|---|
| `health` | `GET /health` | Consulta PostgreSQL y devuelve nombre de la BD, versión, hora del servidor y hora de arranque de PostgreSQL. `503` si la BD no responde. |
| `catalog` | (sin endpoints aún) | Entidades `Category` y `Product` (tablas `category` y `product`) y sus repositorios. |

### Errores

Todas las respuestas de error son `ProblemDetail` (RFC 9457) generadas en
`shared.error.GlobalExceptionHandler`. La causa se registra en el log y nunca se
devuelve al cliente.
Detalle y mapeos: [ADR 0003](adr/0003-formato-de-errores.md).

### Configuración

- Un solo `.env` en la raíz (plantilla `.env.example`), leído por Docker Compose y por Spring Boot.
- El backend no arranca si falta `DB_URL`, `DB_USERNAME`, `DB_PASSWORD` o `CORS_ALLOWED_ORIGINS`.
- Perfil por defecto `dev`; CORS explícito (nunca `*`), sin proxy de Angular.

Detalle: [ADR 0002](adr/0002-configuracion-y-perfiles.md).

### Tests

| Tipo | Convención | Plugin | Necesita |
|---|---|---|---|
| Unitarios | `*Test` | Surefire | Nada externo |
| Integración | `*IT` | Failsafe (perfil `integration`) | PostgreSQL levantado |

Comandos: [README](../README.md#tests).

## Frontend

- **Standalone y zoneless** (valores por defecto de Angular 22).
- **Una carpeta por feature** en `src/app/features/<feature>/`. Hoy: `health`.
- **Transversal** en `src/app/core/` (p. ej. `problem-detail.ts`, el tipo de error del backend).
- **Nombres de Angular 22:** `health-page.ts` exporta `HealthPage`, sin sufijo `.component`.
  Cada feature agrupa page (`*-page.ts/.html/.scss`), servicio (`*.service.ts`) y modelo (`*.model.ts`).
- **Rutas** en `app.routes.ts`; **URL del backend** en `src/environments/`.
- **Tests:** Vitest. **Formato:** Prettier.

## Infraestructura local

`infra/docker-compose.yml` levanta solo PostgreSQL (puerto local 5433, volumen
`anaquelcommerce-pgdata`, healthcheck con `pg_isready`). Backend y frontend se ejecutan
fuera de Docker durante el desarrollo.
