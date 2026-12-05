---
name: backend-module
description: Crea o amplía un módulo del backend de AnaquelCommerce (paquete com.anaquelcommerce.<módulo> con controller, service, repository, DTOs, errores de dominio, migración y tests). Úsala al implementar endpoints o dominios nuevos como catálogo, productos o categorías.
argument-hint: "<módulo>"
---

# Módulo de backend: $ARGUMENTS

Requisito: el diseño de la tarea está aprobado. Si no, para y propónlo primero.

## Antes de escribir

- Lee `docs/architecture.md` y el módulo `health` como referencia de estructura.
- Si el módulo usa datos de otro módulo, será a través del servicio de ese módulo.
- Identifica los conceptos nuevos de la tarea y explícalos según `AGENTS.md` (Aprendizaje).

## Piezas, en este orden

1. **Migración**, si cambia el esquema.
2. **Repository:** acceso a datos con la tecnología fijada en el diseño aprobado.
3. **Service:** lógica de negocio. Errores de dominio como excepciones propias.
4. **Controller:** solo HTTP; delega en el servicio y devuelve DTOs, nunca entidades.
5. **DTOs** de entrada y salida.
6. **Errores:** un `@ExceptionHandler` en `GlobalExceptionHandler` por cada excepción de dominio nueva.
7. **Configuración:** variables nuevas en `.env.example` y en `REQUIRED_PROPERTIES` si son obligatorias.

## Tests

Antes de escribirlos, explica qué tipo de prueba es cada uno y qué comportamiento verifica.

- **Service:** unitario `*Test`, con las dependencias simuladas. Cubre el caso feliz, los
  casos límite y cada error de dominio.
- **Controller:** códigos HTTP y forma del JSON, incluido el `ProblemDetail` de los errores.
- **Repository y migraciones:** `*IT` contra PostgreSQL. Las consultas propias deben probarse
  contra la base real, no simuladas.

## Al terminar

- Añade el módulo y sus endpoints a la tabla **Módulos y API** de `docs/architecture.md`.
- Ejecuta la skill `verify`.
- Explica la responsabilidad de cada clase creada y el recorrido de una petición
  (controller → service → repository → BD → respuesta).
