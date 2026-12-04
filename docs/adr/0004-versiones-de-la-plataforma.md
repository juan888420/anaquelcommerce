# ADR 0004: Versiones de la plataforma

**Estado:** Aceptado · **Fecha:** 2026-12-04

## Contexto

Las versiones de partida condicionan la documentación que se consulta, los cambios de API y el soporte de seguridad. Deben elegirse con datos verificados en el momento de crear el proyecto, no de memoria.

## Decisión

| Componente | Versión | Fuente (consultada el 2026-12-04) |
|---|---|---|
| Java | 21 (Eclipse Temurin 21.0.13) | LTS fijada en el stack del proyecto |
| Spring Boot | 4.2.0 | `bootVersion.default` del metadata de start.spring.io (opciones estables: 4.2.0, 4.1.3, 4.0.10) |
| Maven | 3.10.2 (vía `mvnw`) | Wrapper generado por Spring Initializr |
| Driver PostgreSQL (JDBC) | 42.7.14 | Gestionado por Spring Boot |
| PostgreSQL | 17 (`postgres:17-alpine`, 17.12 al crear) | Major fijada; compatible con Azure Database for PostgreSQL (Fase 6) |
| Node.js | ≥ 26.0.0 (probado con 26.14.0) | `engines` de `@angular/cli@22.3.0`: `^22.22.3 \|\| ^24.15.0 \|\| >=26.0.0` |
| Angular CLI | 22.3.0 | `npm view @angular/cli version` |
| Angular / Material / CDK | 22.3.2 | `npm view @angular/core version`, `npm view @angular/material version` |
| TypeScript | 6.0.3 | Instalado por Angular CLI 22.3.0 |
| Vitest | 5.1.2 | Runner de tests por defecto de Angular CLI 22 |

**Spring Boot 4 en lugar de 3.x:** start.spring.io ya no ofrece ninguna 3.x, y la 3.5.x no tiene soporte OSS a esta fecha. Boot 4 trae cambios respecto a los tutoriales de 3.x:
- El starter web se llama `spring-boot-starter-webmvc`.
- Los starters de test están separados (`spring-boot-starter-jdbc-test`, `spring-boot-starter-webmvc-test`).
- Usa Jackson 3.

**Tests de backend separados en unitarios e integración:**
- `./mvnw verify` ejecuta solo los tests unitarios (`*Test`, Surefire) y no necesita Docker.
- `./mvnw verify -Pintegration` ejecuta además los tests de integración (`*IT`, Failsafe) y necesita PostgreSQL levantado.
- Testcontainers (Fase 3) eliminará el paso manual de levantar PostgreSQL.

**Frontend:** el proyecto es standalone y zoneless (los valores por defecto de Angular 22). Vitest se mantiene como runner por ahora. El roadmap menciona Jest en la Fase 5, y esa decisión se revisará entonces.

## Consecuencias

- Al buscar documentación hay que usar la de Spring Boot 4 y Angular 22; muchos ejemplos de internet son de versiones anteriores.
- Las actualizaciones de versión se registran actualizando este ADR o con uno nuevo que lo sustituya.
