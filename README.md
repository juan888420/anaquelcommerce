# AnaquelCommerce

Plataforma e-commerce: tienda para clientes y panel de administración.

**Stack:** Angular 22 + Angular Material, Java 21 + Spring Boot 4, PostgreSQL 17, Docker. Kafka y Azure llegan en fases posteriores.

**Estado:** Fase 0 completada; Fase 1 (Catálogo) en curso. Ver [docs/roadmap.md](docs/roadmap.md).

## Requisitos

| Herramienta | Versión |
|---|---|
| JDK | 21 (p. ej. Eclipse Temurin), con `java` en el `PATH` o `JAVA_HOME` definido |
| Docker | Docker Desktop (o Docker Engine + Compose v2) |
| Node.js | ≥ 26.0.0, o 24.15+ / 22.22+ (lo exige Angular CLI 22) |

No hace falta instalar Maven ni Angular CLI globalmente: se usan `./mvnw` y los scripts de `npm`.

## Puesta en marcha

Todos los comandos se ejecutan desde la raíz del repositorio, salvo que se indique otra cosa.

```bash
# 1. Configuración local (una sola vez). Cambia las contraseñas si quieres.
cp .env.example .env

# 2. PostgreSQL
docker compose --env-file .env -f infra/docker-compose.yml up -d

# 3. Backend (http://localhost:8080). En Windows sin Git Bash: mvnw.cmd
cd backend && ./mvnw spring-boot:run

# 4. Frontend (http://localhost:4200), en otra terminal
cd frontend && npm install && npm start
```

Abre http://localhost:4200: verás el estado del sistema con los datos de PostgreSQL.

Para parar PostgreSQL: `docker compose --env-file .env -f infra/docker-compose.yml down` (añade `-v` para borrar también los datos).

## Configuración

- Toda la configuración local vive en `.env` (git-ignored). Docker Compose la lee con `--env-file`, y Spring Boot la importa automáticamente al arrancar desde `backend/` o desde la raíz.
- Las variables de entorno del sistema tienen prioridad sobre `.env`.
- Si falta `DB_URL`, `DB_USERNAME`, `DB_PASSWORD` o `CORS_ALLOWED_ORIGINS`, el backend no arranca e indica cuál falta.
- Perfil de Spring por defecto: `dev`.

Detalles en [ADR 0002](docs/adr/0002-configuracion-y-perfiles.md).

## Estructura

```
backend/    Spring Boot (monolito modular: un paquete por módulo bajo com.anaquelcommerce)
frontend/   Angular + Material (src/app/features/<feature>/)
infra/      docker-compose.yml (PostgreSQL)
docs/       roadmap y ADRs (docs/adr/)
```

## Tests

```bash
cd backend
./mvnw verify                 # tests unitarios, no necesita Docker
./mvnw verify -Pintegration   # también tests de integración (*IT), necesita PostgreSQL levantado

cd frontend
npx ng test --watch=false     # Vitest
```

## API

| Método | Ruta | Descripción |
|---|---|---|
| `GET` | `/health` | Consulta PostgreSQL y devuelve nombre de la BD, versión, hora del servidor y hora de arranque de PostgreSQL. `503` si la BD no responde. |

Los errores siguen el formato ProblemDetail (RFC 9457): ver [ADR 0003](docs/adr/0003-formato-de-errores.md).

## Verificar la Fase 0

Comprueba que los datos que muestra Angular vienen realmente de PostgreSQL:

1. Los valores de la página coinciden con los de la BD:
   ```bash
   docker compose --env-file .env -f infra/docker-compose.yml exec postgres \
     psql -U anaquelcommerce -d anaquelcommerce -c "select current_database(), version(), pg_postmaster_start_time()"
   ```
2. Reinicia PostgreSQL (`docker compose ... restart postgres`) y pulsa **Actualizar**: cambia "PostgreSQL arrancó".
3. Para PostgreSQL (`docker compose ... stop postgres`) y pulsa **Actualizar**: la página muestra el error en unos 3 s. Con `start` y **Actualizar** se recupera.
4. Las conexiones abiertas son del backend:
   ```bash
   docker compose --env-file .env -f infra/docker-compose.yml exec postgres \
     psql -U anaquelcommerce -d anaquelcommerce -c "select application_name, count(*) from pg_stat_activity where application_name = 'anaquelcommerce-backend' group by 1"
   ```
5. En DevTools → Network, la petición `GET http://localhost:8080/health` responde `200` con la cabecera `Access-Control-Allow-Origin: http://localhost:4200`.

## Problemas comunes

- **`password authentication failed` con Docker funcionando:** probablemente tienes otro PostgreSQL instalado en el sistema escuchando en el mismo puerto. Por eso el proyecto usa el **5433** por defecto. Si también está ocupado, cambia `POSTGRES_PORT` y el puerto de `DB_URL` en `.env`.
- **`failed to connect to the docker API`:** Docker Desktop no ha terminado de arrancar. Espera a "Engine running"; si no llega, ejecuta `wsl --update` y reinicia Docker Desktop.
- **`/health` devuelve 503:** PostgreSQL no está levantado o `.env` tiene credenciales distintas a las que tenía el volumen al crearse. Si cambiaste la contraseña después del primer arranque, borra el volumen con `down -v`.
- **Error de CORS en el navegador:** `CORS_ALLOWED_ORIGINS` debe incluir el origen exacto del frontend (`http://localhost:4200`).
- **`MissingRequiredPropertiesException` al arrancar el backend:** no existe `.env` o le falta la variable indicada. Arranca desde `backend/` o desde la raíz.
