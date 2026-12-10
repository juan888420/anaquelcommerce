# Flujo de desarrollo

Cómo se trabaja en AnaquelCommerce. Las fases y su "Listo cuando" están en el
[roadmap](roadmap.md); la arquitectura, en [architecture.md](architecture.md).

## Ciclo de trabajo

Cada tarea recorre estos pasos. La columna de aprendizaje indica qué debe quedar
entendido en cada paso, además de qué debe quedar hecho.

| Paso | Resultado | Aprendizaje |
|---|---|---|
| 1. Entender | Problema y alcance claros, dentro de la fase actual. | Conceptos nuevos que intervienen. |
| 2. Planificar | Diseño propuesto y **aprobado** antes de escribir código. | Alternativas y por qué se elige una. |
| 3. Implementar | Cambio mínimo que respeta la arquitectura. | Responsabilidad de cada componente nuevo. |
| 4. Probar | Tests escritos y ejecutados; comportamiento verificado. | Tipo de prueba, qué verifica, cómo leer un fallo. |
| 5. Revisar | Diff revisado contra la arquitectura y el alcance de la fase. | Errores encontrados y mejoras posibles. |
| 6. Integrar | Commits, push y PR (ver abajo). | Qué cambia en el sistema al integrar. |
| 7. Documentar | ADR, roadmap, README o `architecture.md` actualizados si cambió algo. | Consolidación (ver abajo). |

## Ramas

- Una rama por fase: `fase-N-nombre` (p. ej. `fase-0-cimientos`).
- Trabajo de soporte fuera de una fase: `chore/<tema>`.
- Se integra en `main` mediante PR.

## Commits

- Conventional Commits en inglés (`feat:`, `fix:`, `docs:`, `chore:`...).
- Un commit por tarea del plan.
- No se hace ningún commit sin aprobación explícita del autor.

## Pull requests

- Si existe un issue, la PR lo referencia con `Closes #N`.
- Secciones de la descripción: **Resumen**, **Verificación realizada** (checklist con lo
  comprobado de verdad) y **Notas**.

## Definition of Done

**Tarea:**
- Tests pasan y el comportamiento se ha comprobado, no solo compilado.
- El autor entiende qué se cambió y por qué.
- La documentación afectada está actualizada.

**Fase:**
- Se cumple su "Listo cuando" del roadmap, comprobado de principio a fin.
- Checkboxes del roadmap marcados.
- Decisiones importantes registradas en `docs/adr/`.
- Consolidación de aprendizaje presentada.

## Consolidación de aprendizaje

Al cerrar una funcionalidad o una fase se presenta un resumen breve con:

- Conceptos nuevos.
- Decisiones técnicas relevantes.
- Problemas encontrados y cómo se resolvieron.
- Lo que el autor debería poder explicar por su cuenta.
- Documentación oficial recomendada.
