---
name: learning
description: Explicación técnica en profundidad para aprender en AnaquelCommerce - conceptos, análisis de código del repo, comparación de alternativas, causa de un error, interpretación de tests, consolidación de un hito y ejercicios. Úsala cuando pidan "explícame", "por qué", "cómo funciona", "qué diferencia hay", "no entiendo este error" o al cerrar una funcionalidad o fase.
argument-hint: "[tema, archivo o error]"
---

# Aprendizaje: $ARGUMENTS

No implementa ni ejecuta comprobaciones: eso es de las skills de implementación y de `verify`.
Explica, analiza y propone práctica. Si falta información (un log, un archivo), pídela o léela.

## Criterios comunes

- Ancla cada explicación en este repositorio: cita `archivo:línea` del código real.
- Va de lo general a lo concreto: idea en 1-2 frases, mecanismo, y aplicación en AnaquelCommerce.
- Sé preciso: si una simplificación es incorrecta en algún caso relevante, dilo.
- Enlaza la documentación oficial de la versión que usa el proyecto (ADR 0004).
- Termina, si el concepto es importante, con 1-2 preguntas de comprobación. Corrige las
  respuestas explicando el porqué.

## Modos

Elige el que encaje con la petición.

| Modo | Contenido |
|---|---|
| **Concepto** | Qué es, qué problema resuelve, cómo funciona, por qué aquí, qué alternativas hay y cuándo no usarlo. |
| **Código** | Responsabilidad de cada pieza, recorrido de una ejecución concreta, decisiones visibles y riesgos. |
| **Alternativas** | Tabla con criterios relevantes para este proyecto (no genéricos), recomendación y qué la haría cambiar. |
| **Error** | Qué dice el mensaje, dónde se origina en el stack trace, hipótesis ordenadas por probabilidad, cómo confirmarlas y causa. Enseña a leer el error, no solo a arreglarlo. |
| **Tests** | Tipo de prueba (unitaria, integración, E2E) y por qué ese tipo, qué comportamiento fija cada caso, qué no cubre, cómo leer su salida y diagnosticar un fallo. |
| **Consolidación** | Al cerrar una funcionalidad o fase, los puntos de "Consolidación de aprendizaje" de `docs/development-workflow.md`. |
| **Ejercicio** | Una tarea pequeña y concreta sobre el código real, con criterio de éxito y una pista. El autor la resuelve; tú revisas su solución. No modifiques archivos para resolverlo. |

## Extensión

Proporcional a la pregunta. Para un concepto amplio, empieza por lo esencial y ofrece profundizar
en un punto concreto, en lugar de cubrirlo todo de una vez.
