# AnaquelCommerce
Proyecto de aprendizaje: e-commerce (tienda + panel admin).
Stack: Angular + Material, Java 21 + Spring Boot, PostgreSQL, Flyway,
Docker. Kafka y Azure llegan en fases posteriores.

## Reglas
- Sigue docs/roadmap.md. Trabaja solo en la fase actual; no añadas
  tecnologías de fases futuras.
- Antes de implementar, explica el diseño y espera mi aprobación.
- Monolito modular. Sin microservicios.
- Pagos simulados; nunca datos reales de tarjetas.
- Cada decisión de arquitectura importante va en docs/adr/.
- Una fase termina cuando se cumple su "Listo cuando", no cuando compila.

## Estructura
- `backend/`: Spring Boot 4, Maven. Un módulo = un paquete bajo
  `com.anaquelcommerce` (`health`, ...); lo transversal en `shared`
  (`shared.config`, `shared.error`). Capas: controller → service → repository.
- `frontend/`: Angular 22 standalone y zoneless. Una carpeta por feature en
  `src/app/features/<feature>/`; lo transversal en `src/app/core/`.
  Convención de nombres de Angular 22: `health-page.ts` (clase `HealthPage`).
- `infra/`: `docker-compose.yml` (PostgreSQL en el puerto local 5433).
- Errores: ProblemDetail (RFC 9457) desde `GlobalExceptionHandler`.
- Config: `.env` en la raíz (plantilla `.env.example`), leído por Compose y Spring.

## Comandos
- BD: `docker compose --env-file .env -f infra/docker-compose.yml up -d`
- Backend: `cd backend && ./mvnw spring-boot:run`
- Tests backend: `./mvnw verify` (unitarios, sin Docker) ·
  `./mvnw verify -Pintegration` (también `*IT`, necesita PostgreSQL)
- Frontend: `cd frontend && npm start` · build `npm run build` ·
  tests `npx ng test --watch=false`

## Fase actual
Fase 0: Cimientos