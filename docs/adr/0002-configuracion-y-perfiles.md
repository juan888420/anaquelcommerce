# ADR 0002: Configuración, perfiles y CORS

**Estado:** Aceptado · **Fecha:** 2026-12-04

## Contexto

Docker Compose y Spring Boot necesitan las mismas credenciales de PostgreSQL. Mantenerlas en dos sitios provoca desajustes, y escribirlas en `application.yml` las acabaría subiendo al repositorio. Además, Angular (`:4200`) y Spring Boot (`:8080`) corren en orígenes distintos, así que el navegador aplica CORS.

## Decisión

- **Un solo `.env` en la raíz** (git-ignored; `.env.example` es la plantilla versionada).
  - Docker Compose lo lee con `--env-file .env`.
  - Spring Boot lo importa con `spring.config.import: optional:file:.env[.properties], optional:file:../.env[.properties]`, lo que cubre arrancar desde `backend/` o desde la raíz.
  - Las variables de entorno reales tienen prioridad, que es lo que se usará en la nube.
- **Sin valores por defecto para secretos ni para la URL de la BD**: si falta `DB_URL`, `DB_USERNAME`, `DB_PASSWORD` o `CORS_ALLOWED_ORIGINS`, la aplicación no arranca (`MissingRequiredPropertiesException`).
  - Se declaran con `Environment.setRequiredProperties` en `AnaquelcommerceApplication`. No basta con omitir el default en `application.yml`: al enlazar propiedades, Spring Boot deja `${DB_PASSWORD}` como texto literal, y el fallo aparecería después como un error de autenticación.
- **Puerto local de PostgreSQL: 5433.** El 5432 suele estar ocupado por un PostgreSQL instalado en el sistema; en Windows ese servidor escucha en IPv4, `localhost` resuelve a IPv4 y el backend acabaría hablando con él en lugar de con el contenedor.
- **Perfiles de Spring:** `spring.profiles.default: dev`. `application-dev.yml` solo ajusta el logging. El perfil de producción se crea en la Fase 6 (Azure), no antes.
- **CORS explícito, sin proxy de Angular.** Los orígenes permitidos salen de `app.cors.allowed-origins` (`CORS_ALLOWED_ORIGINS`, separados por comas). Nunca se usa `*`. Un `proxy.conf.json` evitaría CORS en local, pero escondería el problema hasta producción, donde el frontend y la API también estarán en orígenes distintos.
- HikariCP con `connection-timeout: 3000` para que un fallo de la BD se detecte en segundos, no en 30.

## Consecuencias

- Hay que copiar `.env.example` a `.env` antes de arrancar; el README lo indica.
- El formato del `.env` debe ser compatible a la vez con Compose y con `.properties` (`CLAVE=valor`, sin comillas ni `export`).
- Si el backend se ejecuta desde otro directorio de trabajo, el `.env` no se encuentra y hay que exportar las variables.
