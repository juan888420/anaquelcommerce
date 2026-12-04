# ADR 0001: Monolito modular

**Estado:** Aceptado · **Fecha:** 2026-12-04

## Contexto

AnaquelCommerce es un proyecto de aprendizaje desarrollado por una sola persona. Tiene dominios claros (catálogo, autenticación, carrito y pedidos, administración), pero todos comparten base de datos y ritmo de despliegue. Los microservicios añadirían red, despliegues independientes, consistencia eventual y observabilidad distribuida antes de que exista un problema que lo justifique.

## Decisión

- Un único backend Spring Boot, desplegado como un solo artefacto.
- Cada dominio es un **módulo = paquete de primer nivel** bajo `com.anaquelcommerce` (`health`, `catalog`, `orders`...). El código transversal vive en `com.anaquelcommerce.shared`.
- Dentro de cada módulo, capas separadas: controlador (HTTP) → servicio (lógica de negocio) → repositorio (acceso a datos).
- Un módulo no accede al repositorio de otro módulo; si necesita algo, llama a su servicio.
- Una única base de datos PostgreSQL.

## Consecuencias

- Despliegue, depuración y pruebas simples: un proceso, una BD, transacciones locales.
- Los límites entre módulos se mantienen por convención, no por el compilador. Si se erosionan, se evaluará Spring Modulith o reglas de ArchUnit.
- Si un módulo necesita escalar o desplegarse por separado (p. ej. con eventos en la Fase 7), los límites ya marcados facilitan extraerlo.
