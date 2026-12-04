# ADR 0003: Formato de errores con ProblemDetail (RFC 9457)

**Estado:** Aceptado · **Fecha:** 2026-12-04

## Contexto

Sin un manejo central, cada controlador devolvería errores con una forma distinta, y Spring podría filtrar mensajes internos o stack traces. Angular necesita un formato único para mostrar errores.

## Decisión

- Todos los errores HTTP se devuelven como **`ProblemDetail`** (RFC 9457, `application/problem+json`), que Spring soporta de forma nativa y no requiere dependencias.
- Un único `@RestControllerAdvice`, `com.anaquelcommerce.shared.error.GlobalExceptionHandler`, que extiende `ResponseEntityExceptionHandler`:
  - Los errores estándar de Spring MVC (404, 405, 400...) los resuelve la clase base.
  - `DataAccessException` → **503 Database unavailable**.
  - Cualquier otra excepción → **500** con un mensaje genérico.
- La causa real se registra en el log del servidor y **nunca** se incluye en la respuesta.
- Los servicios no capturan excepciones solo para convertirlas en respuestas HTTP; dejan que lleguen al handler.

## Consecuencias

- El frontend lee siempre `title`, `status` y `detail` del mismo formato.
- Las excepciones de dominio de fases futuras (p. ej. stock insuficiente) se añadirán como nuevos `@ExceptionHandler` en este mismo handler.
