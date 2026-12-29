# ADR 0009: Búsqueda sin distinguir acentos con `unaccent`

**Estado:** Aceptado · **Fecha:** 2026-12-28

## Contexto

La búsqueda del catálogo (ADR 0007) ignora mayúsculas, pero no acentos: `introduccion` no encuentra "Introducción". En una tienda en español es habitual escribir sin tildes, y con el buscador ya visible en el frontend parece que el producto no existe. El texto guardado conserva sus acentos, así que la comparación debe normalizar tanto la columna como el texto buscado.

## Decisión

- **Extensión `unaccent` de PostgreSQL**, activada con la migración `V2__enable_unaccent.sql`. Es una extensión *trusted*: puede crearla el dueño de la base de datos sin ser superusuario.
- **Normalización en ambos lados, dentro de PostgreSQL:** `lower(unaccent(...))` sobre la columna y sobre el texto buscado, para que sigan siempre las mismas reglas.
- **`position(...) > 0` en lugar de `LIKE`.** `unaccent` convierte `％` (porcentaje de ancho completo) en `%`, después de que Java haya escapado los comodines: con `LIKE`, ese carácter encontraría todos los productos. `position` compara texto literal y hace innecesario el escape.
- **`ñ` equivale a `n`** (y `ü` a `u`): `muneca` encuentra "muñeca", y `ano` también encuentra "año". Se prefiere un resultado de más a ocultar un producto.
- **El texto se envía como parámetro enlazado**, con `HibernateCriteriaBuilder.value()`, propio de Hibernate y no del estándar JPA.
- Alternativas descartadas:
  - Quitar los acentos en Java: solo normaliza el texto buscado, no la columna.
  - Columna normalizada: duplica datos que hay que mantener sincronizados; solo compensa junto con un índice.
  - Búsqueda de texto completo en español: busca por palabras y raíces, y dejaría de encontrar fragmentos (`prog` en "programar").

Fuentes: pruebas en PostgreSQL 17.12 (imagen `postgres:17-alpine`) y SQL registrado por Hibernate 7.4.15, el 2026-12-28.

## Consecuencias

- La API y el frontend no cambian: `q` conserva su contrato.
- La búsqueda depende de PostgreSQL y solo se puede probar con tests de integración.
- Sigue recorriendo toda la tabla, como antes, y cada fila cuesta algo más. Es irrelevante con el catálogo actual. Si crece, la opción es un índice `pg_trgm`, que exige volver a `LIKE` (con los comodines escapados después de `unaccent`) y una función `IMMUTABLE` propia, porque `unaccent` es `STABLE` y no se puede indexar directamente.
- **Fase 6 (Azure):** Azure Database for PostgreSQL solo permite crear extensiones incluidas en el parámetro de servidor `azure.extensions`. Hay que añadir `UNACCENT` **antes** del primer despliegue; si no, la migración V2 falla y el backend no arranca. Fuentes, consultadas el 2026-12-28: [permitir extensiones](https://learn.microsoft.com/en-us/azure/postgresql/extensions/how-to-allow-extensions) y [extensiones disponibles](https://learn.microsoft.com/en-us/azure/postgresql/extensions/concepts-extensions-by-engine).
