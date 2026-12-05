---
name: verify
description: Verifica los cambios de AnaquelCommerce ejecutando solo las comprobaciones de las zonas modificadas (tests y build de backend y frontend, formato) y resume resultados. Úsala antes de commitear, al terminar una tarea o cuando pidan "verifica", "pasa los tests" o "comprueba que funciona".
---

# Verificar cambios

## 1. Delimita qué comprobar

Mira `git status --short` y `git diff --name-only main...HEAD`.

| Cambios en | Comprobaciones |
|---|---|
| `backend/` | Tests backend (unitarios; integración si PostgreSQL está levantado) |
| `frontend/` | Tests frontend, build y `npx prettier --check src` (desde `frontend/`) |
| Solo `docs/`, `.claude/` o `*.md` | Ningún comando: comprueba que los enlaces relativos de los `.md` cambiados resuelven |

## 2. Ejecuta

- Comandos: sección **Tests** de `README.md` (fuente única). Ejecútalos desde la raíz con `cd backend && ...` o `cd frontend && ...`.
- Integración backend: antes, `docker compose --env-file .env -f infra/docker-compose.yml ps`. Si `postgres` no está `healthy`, no lo levantes por tu cuenta: ejecuta solo los unitarios y repórtalo como omitido.
- Si `mvnw` no encuentra Java, falta `JAVA_HOME` en `.claude/settings.local.json`: dilo, no lo arregles en el comando.

## 3. Reporta

Tabla con una fila por comprobación: **pasa / falla / omitida** y el motivo si se omitió.

Después, en 2-4 líneas: qué comportamiento cubrieron los tests que pasaron y qué parte del cambio
**no** quedó cubierta por ninguna prueba automática.

Si algo falla:
1. Cita el error relevante (no el log entero).
2. Diagnostica: síntoma → hipótesis → evidencia → causa.
3. Propón el arreglo; no lo apliques sin decirlo.

Que todo pase no es por sí solo "terminado": aplica la Definition of Done de `docs/development-workflow.md`.
