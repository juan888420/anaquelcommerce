---
name: adr
description: Redacta un Architecture Decision Record en docs/adr/ con el formato del proyecto. Úsala cuando se tome o se proponga una decisión de arquitectura importante (tecnología, estructura, persistencia, seguridad, convenciones transversales) o cuando pidan "documenta esta decisión".
argument-hint: "<título de la decisión>"
---

# ADR: $ARGUMENTS

## Cuándo merece un ADR

Una decisión que condiciona el código futuro y que no se deduce leyendo el código: elegir una
tecnología o versión, un patrón transversal, un límite entre módulos o un formato compartido.
Un detalle de implementación local no lo merece.

## Pasos

1. Número: el siguiente al mayor de `docs/adr/` (4 dígitos).
2. Archivo: `docs/adr/NNNN-<titulo-en-kebab-case>.md`, en español.
3. Sigue exactamente la estructura de los ADR existentes:

```markdown
# ADR NNNN: <Título>

**Estado:** Propuesto · **Fecha:** <AAAA-MM-DD de hoy>

## Contexto

<El problema y las fuerzas en juego. Sin la solución.>

## Decisión

<Lo que se decide, en viñetas concretas y verificables.>

## Consecuencias

<Lo que se gana, lo que cuesta y lo que obliga a hacer después.>
```

4. Datos verificables (versiones, comportamientos de una librería): cita la fuente y la fecha de
   consulta, como en ADR 0004. No escribas de memoria.
5. Alternativas descartadas: dentro de **Decisión**, con el motivo de descartarlas.
6. **Estado:**
   - Pasa a `Aceptado` solo cuando el autor lo aprueba.
   - Si sustituye a otro ADR, márcalo en ambos: "Sustituido por ADR NNNN" y "Sustituye a ADR MMMM".
7. Si la decisión cambia cómo es el sistema, actualiza también `docs/architecture.md` (el qué) y
   enlaza al ADR (el porqué). No copies el razonamiento allí.
