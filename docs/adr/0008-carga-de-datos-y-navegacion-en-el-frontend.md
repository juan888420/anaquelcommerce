# ADR 0008: Carga de datos y navegación en el frontend

**Estado:** Propuesto · **Fecha:** 2026-12-23

## Contexto

El listado y el detalle del catálogo son las primeras páginas de negocio del frontend. Las fases siguientes repetirán el mismo problema (buscador y filtros, pedidos, panel de administración): pedir datos que dependen de la URL, mostrar carga y errores, y evitar que una respuesta lenta sustituya a otra más reciente. La página `health` se suscribe a mano y gestiona tres signals; al depender de un parámetro que cambia, ese enfoque obliga además a cancelar peticiones a mano. La aplicación es zoneless, así que el estado de la vista debe vivir en signals.

## Decisión

- **Carga con `rxResource`** (`@angular/core/rxjs-interop`), con el parámetro de la URL como `params`. Los servicios siguen devolviendo `Observable`. Al cambiar el parámetro, cancela la petición anterior.
  - `value()` lanza una excepción en estado de error: las plantillas comprueban antes `isLoading()`, `error()` o `hasValue()`.
  - Descartado `subscribe` manual: obliga a repetir en cada página los signals de estado y la cancelación.
  - Descartado `httpResource`: hace la petición desde el componente y deja sin función a los servicios.
  - `health` no se migra: solo carga al entrar y al pulsar un botón.
- **La URL es la fuente de verdad de la navegación.** La página actual vive en `?page=N`, así que funcionan Atrás, recargar y compartir el enlace.
  - Empieza en 1 en la URL y en 0 en la API; la conversión se hace en un único sitio, `ProductListPage`.
  - Un valor que no sea un entero positivo de hasta 6 cifras equivale a la página 1.
  - Descartado guardar la página en un signal: se pierde al recargar y al volver del detalle.
- **Parámetros de ruta como `input()`**, con `withComponentInputBinding()`. Descartado leer `ActivatedRoute` en cada página: exige convertir sus observables a signals.
- **Errores en español mediante `httpErrorMessage`** (`core/`):
  - Sin respuesta (`status 0`): "No se puede contactar con el servidor.".
  - `5xx`: texto fijo. El `detail` del backend está en inglés y describe detalles internos.
  - `4xx`: `detail` del `ProblemDetail`. El `404` del detalle tiene su propio mensaje y no ofrece reintentar.
  - Excepción: `health` muestra siempre el `detail`, porque es una página de diagnóstico.
- **Paginador propio (`Pager`) en lugar de `mat-paginator`.** `mat-paginator` importa siempre su selector de tamaño (`select`, `form-field`, `overlay`, `forms`), aunque se oculte con `hidePageSize`.

  | Build de producción | Total | Comprimido |
  |---|---|---|
  | Listado con `mat-paginator` | 656,91 kB | 147,56 kB |
  | Listado sin paginador | 397,11 kB | 100,58 kB |
  | Listado, detalle, barra superior y `Pager` | 407,95 kB | 102,52 kB |

  - Los botones usan `disabledInteractive`: se anuncian como deshabilitados, pero conservan el foco al llegar al último resultado con el teclado.
  - Descartado subir el límite de aviso del bundle (500 kB): ocultaba un coste evitable.
- **Precios en pesos colombianos sin decimales**, con `PricePipe` y locale `es-CO`. Angular formatea COP con dos decimales por defecto.

Fuentes: paquetes instalados de Angular y Angular Material 22.3.2 y salida de `ng build --stats-json`, consultados el 2026-12-23.

## Consecuencias

- Toda página nueva que dependa de la URL sigue el mismo patrón: `input()` → `rxResource` → plantilla con sus estados. El buscador y los filtros añadirán parámetros a la URL, no estado propio.
- El código del paginador y su accesibilidad son responsabilidad nuestra. Si otra pantalla necesita `mat-select`, parte del ahorro se pierde y conviene volver a medir.
- El `detail` de los `4xx` también está en inglés. Hoy el frontend no provoca ninguno salvo el `404`, pero los formularios de las fases 2 y 4 necesitarán mensajes propios.
- El frontend oculta decimales, pero la base de datos los admite: un precio de `59900.50` se mostraría redondeado. Exigir pesos enteros corresponde al CRUD de la Fase 4.
- "Volver al catálogo" lleva siempre a la página 1; el botón Atrás del navegador sí conserva la página.
