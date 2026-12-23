# ADR 0007: Convenciones de la API REST

**Estado:** Aceptado · **Fecha:** 2026-12-23

## Contexto

La Fase 1 publica los primeros endpoints de negocio (lectura del catálogo), que consumirá Angular. Las fases siguientes añadirán más listados (pedidos en la Fase 3, panel de administración en la Fase 4), así que las decisiones sobre rutas, paginación, validación de parámetros y respuestas vacías se repetirán en cada endpoint. El JSON de la API es un contrato con el frontend: si cambia por una actualización de librería, Angular se rompe sin que haya cambiado nuestro código. Los errores ya siguen ADR 0003 (`ProblemDetail`).

## Decisión

- **Prefijo `/api`** para los endpoints de negocio (`/api/products`, `/api/categories`). Separa la API de las rutas de Angular en logs, CORS y el ingress de la Fase 6. `/health` queda fuera: es operativo, no parte de la API.
- **Listados paginados con un `record PageResponse<T>` propio** (`shared.web`): `{ content, page, size, totalElements, totalPages }`, con `page` empezando en 0.
  - Descartado devolver `Page<T>`: serializa detalles internos (`pageable`, `sort`...) y Spring Data registra un aviso porque ese JSON no es estable (`SpringDataJacksonConfiguration$PageModule$WarningLoggingModifier`).
  - Descartados `PagedModel<T>` y `spring.data.web.pageable.serialization-mode=via-dto`: dan un JSON estable, pero el contrato lo define la librería.
  - Fuente de las tres clases: `spring-data-commons-4.2.0.jar`, consultado el 2026-12-23.
- **Parámetros de consulta validados con Bean Validation** (`@Min`, `@Max`, `@Size` en los parámetros del controller). Spring MVC valida el método por sí mismo y lanza `HandlerMethodValidationException`, que `ResponseEntityExceptionHandler` convierte en un 400 `ProblemDetail`.
  - **Sin `@Validated` en la clase del controller:** activa además la validación por AOP, que lanza `ConstraintViolationException`; la clase base no la conoce y acaba en un 500. Comprobado el 2026-12-23 con un test de mutación sobre `ProductControllerTest`.
  - Descartado `Pageable` con `spring.data.web.pageable.max-page-size`: recorta en silencio (`size=1000` pasa a 50) y acepta `sort` sobre cualquier propiedad; una inexistente lanza `PropertyReferenceException`, que termina en 500.
  - Dependencia: `spring-boot-starter-validation` (Hibernate Validator 9.1.6.Final, Jakarta Validation 3.1.1, gestionadas por Spring Boot 4.2.0; fuente: `./mvnw dependency:tree`, consultado el 2026-12-23).
- **Orden determinista:** todo listado paginado ordena por un criterio que termina en una columna única (hoy `name, id`). Con paginación por offset, un empate permite que PostgreSQL devuelva las filas en distinto orden en cada consulta, y una fila puede repetirse o desaparecer entre páginas. La ordenación elegida por el cliente no se ofrece hasta que haga falta.
- **Colección vacía frente a 404:**
  - Un listado o un filtro sin resultados devuelve **200** con `content: []`: búsqueda sin coincidencias, categoría inexistente o página fuera de rango.
  - Solo un recurso pedido por su identificador que no existe devuelve **404** (`GET /api/products/{slug}`).
- **Identificador en la URL:** si un recurso tiene un `slug` único, la URL pública lo usa (`/api/products/{slug}`). El `id` se sigue devolviendo en el JSON.
- **Respuestas siempre con DTOs** (`record`), nunca entidades, convertidos dentro de la transacción del servicio (ver ADR 0006: `open-in-view` desactivado).

## Consecuencias

- El contrato JSON es nuestro: una actualización de Spring Data no cambia lo que recibe Angular. Cuesta mantener `PageResponse` (unas 15 líneas).
- Un parámetro inválido nunca produce un 500 ni se corrige en silencio. El `detail` del 400 es genérico (`"Validation failure"`); si el frontend necesita saber qué parámetro falló, habrá que personalizar `handleHandlerMethodValidationException`.
- Cada nuevo listado debe declarar su orden con desempate y sus límites de `size`.
- La paginación por offset se degrada con offsets muy grandes. Es irrelevante con el catálogo actual; si algún día importa, habrá que pasar a paginación por cursor (*keyset*).
- La búsqueda de texto del catálogo usa `LIKE` sin distinguir mayúsculas, con los comodines escapados. **No ignora acentos:** `introduccion` no encuentra "Introducción". Resolverlo requiere la extensión `unaccent` y una migración, y queda como mejora futura.
