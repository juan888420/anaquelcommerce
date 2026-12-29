# Roadmap de AnaquelCommerce

Ciclo de trabajo y Definition of Done de cada fase: [development-workflow.md](development-workflow.md).

## Fase 0: Cimientos
- [x] Carpetas `frontend/`, `backend/`, `infra/`, `docs/`.
- [x] `docker-compose` con PostgreSQL.
- [x] Spring Boot con `/health` que consulta la BD; Angular base con Material.
- [x] Perfiles de Spring, variables de entorno, CORS, manejo central de errores.
- **Listo cuando:** Angular llama al backend y muestra datos que vienen de PostgreSQL.

## Fase 1: Catálogo
- [x] Entidades `Product` y `Category` (JPA/Hibernate), migraciones Flyway.
- [x] API REST de lectura, pruebas con JUnit y Mockito.
- [x] Angular: lista, detalle, buscador y filtros.
- **Listo cuando:** navegas el catálogo y las pruebas pasan.

## Fase 2: Autenticación y roles
- Registro y login con Spring Security, JWT y BCrypt; expiración del token.
- Roles `CUSTOMER` y `ADMIN`, aplicados en el backend.
- Angular: interceptor y guards.
- **Listo cuando:** un cliente no puede acceder a rutas de admin, ni en Angular ni en la API.

## Fase 3: Carrito y pedidos
- Carrito, pedidos, líneas, stock con `@Transactional` y `@Version`.
- Pago simulado; estados PENDIENTE, PAGADO, ENVIADO, CANCELADO.
- Pruebas de integración con Testcontainers.
- **Listo cuando:** compras de principio a fin sin sobreventa de stock.

## Fase 4: Panel de administración
- CRUD de productos y categorías, gestión de pedidos, dashboard básico.
- **Listo cuando:** un admin opera la tienda sin tocar la BD.

## Fase 5: Calidad y CI
- Jest, Cypress (flujo completo), cobertura.
- GitHub Actions: pruebas y build en cada PR.
- **Listo cuando:** un PR con una prueba rota queda bloqueado.

## Fase 6: Docker y Azure
- Dockerfiles, Compose completo, imágenes en ACR, Container Apps.
- PostgreSQL gestionado, Key Vault, Bicep, Application Insights, CD.
- **Listo cuando:** la tienda corre en una URL pública y se despliega sola.

## Fase 7: Kafka (opcional)
- Evento `OrderCreated`, consumidor con Spring Kafka.
- Reintentos e idempotencia del consumidor.
- Extra opcional: Transactional Outbox.
- **Listo cuando:** un evento duplicado produce un solo efecto.

## Fase 8: Documentación
- README completo, diagrama de arquitectura, ADRs, demo grabada.
- **Listo cuando:** alguien que no conoce el proyecto lo levanta en 15 minutos.