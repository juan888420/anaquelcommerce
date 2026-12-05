---
name: integrate
description: Integra el trabajo terminado de AnaquelCommerce - commits por tarea, push y pull request.
disable-model-invocation: true
argument-hint: "[número de issue]"
---

# Integrar

Convenciones de ramas, commits y PR: `docs/development-workflow.md`. Issue: $ARGUMENTS

## 1. Comprueba que se puede integrar

- La rama no es `main`. Si lo es, propón una rama según el workflow y espera.
- `verify` está en verde para lo que se va a integrar (ejecútala si no se hizo tras el último cambio).
- No hay archivos que no deban subirse (`.env`, `settings.local.json`, logs, builds).

## 2. Propón los commits

- Agrupa los cambios por tarea del plan: un commit por tarea.
- Para cada uno: archivos y mensaje Conventional Commit en inglés, con el trailer de coautoría.
- Muestra la propuesta y **espera aprobación** antes de commitear.

## 3. Push y pull request

Tras la aprobación:

1. `git push -u origin <rama>`.
2. Si no existe PR, `gh pr create` con:
   - Título Conventional Commit.
   - Cuerpo con las secciones del workflow (Resumen, Verificación realizada, Notas).
   - `Closes #<issue>` si se indicó un issue.
3. Si una tarea cierra ítems del roadmap, propón marcar sus checkboxes en el mismo PR.

## 4. Explica qué se integra

En 3-5 líneas: qué cambia en el sistema cuando se fusione este PR y qué queda pendiente.
