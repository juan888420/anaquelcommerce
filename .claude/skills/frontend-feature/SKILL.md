---
name: frontend-feature
description: Crea o amplía una feature del frontend Angular de AnaquelCommerce (carpeta src/app/features/<feature> con page, servicio HTTP, modelo, ruta y specs). Úsala al implementar pantallas como listado, detalle, buscador o filtros del catálogo.
argument-hint: "<feature>"
---

# Feature de frontend: $ARGUMENTS

Requisito: el diseño de la tarea está aprobado y el endpoint del backend existe o está definido.

## Antes de escribir

- Lee `docs/architecture.md` (sección Frontend) y la feature `health` como referencia.
- Identifica los conceptos nuevos de la tarea y explícalos según `AGENTS.md` (Aprendizaje).

## Piezas

1. **Modelo** (`<feature>.model.ts`): interfaces que reflejan el JSON real del endpoint.
2. **Servicio** (`<feature>.service.ts`): llamadas HTTP; sin lógica de presentación.
3. **Page** (`<nombre>-page.ts/.html/.scss`): estado con signals y los tres estados de la
   vista (cargando, error, datos), y vacío cuando aplique.
4. **Ruta** en `app.routes.ts`.
5. Componentes de Material ya incluidos en el proyecto; no añadas librerías de UI.

## Tests

Antes de escribirlos, explica qué tipo de prueba es cada uno y qué comportamiento verifica.

- **Servicio:** la petición sale con el método y la URL correctos (HTTP simulado con `provideHttpClientTesting`).
- **Page:** cada estado de la vista se pinta según lo que devuelve el servicio, incluido el
  error del backend (`ProblemDetail`) y el backend inalcanzable.

## Al terminar

- Actualiza la lista de features en `docs/architecture.md` si es nueva.
- Ejecuta la skill `verify`.
- Explica cómo fluye un dato desde la respuesta HTTP hasta la plantilla.
