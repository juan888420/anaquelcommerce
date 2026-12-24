---
paths:
  - "frontend/**"
---

# Convenciones del frontend

Estructura de carpetas y nombres de archivo: `docs/architecture.md`. Aquí solo cómo se escribe el código.

## Componentes

- Standalone: cada componente declara sus dependencias en `imports` (incluidos los módulos de
  Material que usa). No se crean `NgModule`.
- Zoneless: el estado que pinta la vista vive en signals (`signal`, `computed`); no se asume que
  Zone.js detecte cambios.
- Dependencias con `inject()`, no por constructor.
- Miembros que usa la plantilla: `protected readonly`.
- Plantilla y estilos en archivos propios (`templateUrl`, `styleUrl`).
- Control de flujo nativo en plantillas (`@if`, `@for`), no `*ngIf` ni `*ngFor`.

## Servicios y HTTP

- Servicios con `@Injectable({ providedIn: 'root' })` que devuelven `Observable`.
- URL base desde `environment.apiUrl`; nunca URLs del backend escritas a mano.
- Errores: el texto para el usuario sale de `httpErrorMessage` (`core/http-error-message.ts`).
  `status === 0` significa backend inalcanzable; un 5xx muestra un texto fijo en español; en un 4xx se
  muestra el `detail` del `ProblemDetail` (`core/problem-detail.ts`). Excepción: `health` muestra
  siempre el `detail`, porque es una página de diagnóstico.
- Modelos de respuesta como `interface` en `<feature>.model.ts`, reflejando el JSON del backend.

## Texto y formato

- Textos de la interfaz en español; identificadores y comentarios en inglés.
- Prettier (`frontend/.prettierrc`) decide el formato.

## Tests

- Vitest con `TestBed`, archivos `*.spec.ts` junto al código que prueban.
