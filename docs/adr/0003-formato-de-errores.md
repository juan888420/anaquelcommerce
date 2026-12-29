# ADR 0003: Formato de errores con ProblemDetail (RFC 9457)

**Estado:** Aceptado · **Fecha:** 2026-12-04

## Contexto

Sin un manejo central, cada controlador devolvería errores con una forma distinta, y Spring podría filtrar mensajes internos o stack traces. Angular necesita un formato único para mostrar errores.

## Decisión

- Todos los errores HTTP se devuelven como **`ProblemDetail`** (RFC 9457, `application/problem+json`), que Spring soporta de forma nativa y no requiere dependencias.
- Un único `@RestControllerAdvice`, `com.anaquelcommerce.shared.error.GlobalExceptionHandler`, que extiende `ResponseEntityExceptionHandler`:
  - Los errores estándar de Spring MVC (404, 405, 400...) los resuelve la clase base.
  - `DataAccessException` y `CannotCreateTransactionException` → **503 Database unavailable**. La segunda (añadida el 2026-12-28) es la que llega con la BD caída desde un método `@Transactional`: la conexión se pide al abrir la transacción, y esa excepción no desciende de `DataAccessException`. No se incluye toda `TransactionException`, porque también abarca errores de programación, que deben ser 500.
  - Cualquier otra excepción → **500** con un mensaje genérico.
- La causa real se registra en el log del servidor y **nunca** se incluye en la respuesta.
- Los servicios no capturan excepciones solo para convertirlas en respuestas HTTP; dejan que lleguen al handler.

## Consecuencias

- El frontend lee siempre `title`, `status` y `detail` del mismo formato.
- Las excepciones de dominio de fases futuras (p. ej. stock insuficiente) se añadirán como nuevos `@ExceptionHandler` en este mismo handler.
