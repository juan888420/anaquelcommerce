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
- **Código transversal** en `com.anaquelcommerce.shared`: `shared.config` (CORS), `shared.error` (errores) y
  `shared.web` (`PageResponse`, el formato JSON común de los listados paginados).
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
| `catalog` | `GET /api/products` | Lista paginada de productos (sin `description`), ordenada por nombre e id. Parámetros: `page` (desde 0, por defecto 0), `size` (1-50, por defecto 12), `q` (texto en nombre o descripción, máx. 100) y `category` (slug). Parámetro inválido: `400`. Sin resultados: `200` con `content: []`. |
| `catalog` | `GET /api/products/{slug}` | Detalle de un producto con su categoría. `404` si el slug no existe. |
| `catalog` | `GET /api/categories` | Todas las categorías ordenadas por nombre, sin paginar. |

Convenciones comunes de la API (prefijo `/api`, paginación, validación, orden, 200 frente a 404):
[ADR 0007](adr/0007-convenciones-de-la-api-rest.md).

`CatalogService` es la entrada al módulo `catalog`: devuelve DTOs construidos dentro de una transacción de solo
lectura. Los filtros opcionales son Specifications de Spring Data (`ProductSpecifications`), y las consultas de
productos cargan la categoría con `@EntityGraph`: una página son 2 sentencias SQL (datos y recuento).

### Errores

Todas las respuestas de error son `ProblemDetail` (RFC 9457) generadas en
`shared.error.GlobalExceptionHandler`. La causa se registra en el log y nunca se
devuelve al cliente.
Detalle y mapeos: [ADR 0003](adr/0003-formato-de-errores.md).

Excepciones de dominio con handler propio: `ProductNotFoundException` → `404`. Los parámetros de consulta
inválidos (Bean Validation o tipo incorrecto) los convierte en `400` la clase base `ResponseEntityExceptionHandler`.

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

### Limitaciones conocidas

Comportamientos actuales que se aceptan por ahora y quedan como mejora pendiente:

- **Búsqueda sin ignorar acentos:** `q=introduccion` no encuentra "Introducción". Requiere la extensión
  `unaccent` de PostgreSQL y una migración ([ADR 0007](adr/0007-convenciones-de-la-api-rest.md)).
- **`DataAccessException` siempre es `503`:** el handler trata cualquier excepción de acceso a datos como "base de
  datos no disponible", incluidas las que vienen de un error de programación (p. ej.
  `InvalidDataAccessApiUsageException`), que deberían ser `500`.
- **Slug con `/` codificada:** Tomcat rechaza `%2F` en la ruta con un `400` propio, sin `ProblemDetail` ni cabeceras
  CORS. El navegador bloquea la respuesta y el frontend muestra "No se puede contactar con el servidor.".
- **`shared.error` importa `catalog.ProductNotFoundException`:** el código transversal depende de un módulo.
  Cuando haya más excepciones de "no encontrado" (Fase 3), conviene una base común en `shared` que invierta
  esa dependencia.

## Frontend

- **Standalone y zoneless** (valores por defecto de Angular 22).
- **Una carpeta por feature** en `src/app/features/<feature>/`. Hoy: `catalog` y `health`.
- **Transversal** en `src/app/core/`: tipos comunes de la API (`ProblemDetail`, `PageResponse`), `httpErrorMessage`
  (error HTTP → texto para el usuario) y `PricePipe` (pesos colombianos sin decimales).
- **Barra superior** en `App`, común a todas las páginas, con enlace al catálogo.
- **Nombres de Angular 22:** `health-page.ts` exporta `HealthPage`, sin sufijo `.component`.
  Cada feature agrupa page (`*-page.ts/.html/.scss`), servicio (`*.service.ts`) y modelo (`*.model.ts`).
- **Rutas** en `app.routes.ts` (tabla de abajo); **URL del backend** en `src/environments/`.
- **Locale:** `es-CO` para toda la aplicación (`app.config.ts`).
- **Tests:** Vitest, con HTTP simulado (no necesitan el backend). **Formato:** Prettier.

| Ruta | Página | Datos |
|---|---|---|
| `/products?q=…&category=…&page=N` | `ProductListPage` | `GET /api/products`, 12 por página, y `GET /api/categories`. Los tres parámetros son opcionales. `N` empieza en 1; un valor inválido equivale a 1. `q` se recorta a 100 caracteres. Un parámetro repetido cuenta como ausente. |
| `/products/:slug` | `ProductDetailPage` | `GET /api/products/{slug}` |
| `/health` | `HealthPage` | `GET /health` |
| `/` y cualquier otra | Redirige a `/products` | |

**Flujo de datos del catálogo:** URL → `input()` de la página (lo enlaza el router) → `rxResource` → `CatalogService` →
plantilla. Al cambiar la URL se cancela la petición pendiente y se lanza la nueva. `Pager` no conoce la URL: emite el
índice pedido y la página navega. Cada página pinta sus estados: cargando, error, vacío (listado) o inexistente
(detalle), y datos. El listado distingue tres vacíos: página fuera de rango, filtros sin coincidencias y catálogo vacío. Motivos y alternativas: [ADR 0008](adr/0008-carga-de-datos-y-navegacion-en-el-frontend.md).

**Filtros del catálogo** (`ProductFilters`): la búsqueda se aplica al enviar el formulario, no al teclear, y cada
categoría es un enlace con su propia URL. Buscar o cambiar de categoría conserva el otro filtro y elimina `page`;
paginar conserva ambos. Al cambiar un filtro, el total anterior se borra hasta que llega el nuevo resultado. El
componente carga las categorías por su cuenta: si fallan, la búsqueda y el listado siguen funcionando.

## Infraestructura local

`infra/docker-compose.yml` levanta solo PostgreSQL (puerto local 5433, volumen
`anaquelcommerce-pgdata`, healthcheck con `pg_isready`). Backend y frontend se ejecutan
fuera de Docker durante el desarrollo.
