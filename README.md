# Republic Beer Garden · Pide desde tu mesa

Web app para el local: el cliente pide y paga desde su mesa, y el personal lo ve en vivo.

| Vista | Ruta | Dispositivo |
|---|---|---|
| Cliente | `/mesa/?t=<código del QR>` | Móvil |
| Mesonero | `/mesonero/` | Móvil o tablet |
| Caja | `/caja/` | Computadora o tablet |
| Admin | `/admin/` | Computadora y teléfono |

## Stack
Vite + TypeScript (Preact en los paneles del personal) · Supabase (Postgres, Auth, Realtime, Storage) · Vercel.
El plan completo está en [docs/ARQUITECTURA.md](docs/ARQUITECTURA.md).

## Empezar
Requisito: Node 18 o superior.

```
npm install
npm run dev        # abre http://localhost:5173
```

Sin variables de entorno, la app usa **datos de prueba** en el navegador. Abre `/mesa/?mesa=12` en una pestaña y `/mesonero/` o `/caja/` en otra: lo que pide la mesa aparece en los paneles.

Para usar Supabase, copia `.env.example` a `.env` y llena `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`.

## Base de datos
- `supabase/migrations/`: el esquema (tablas, reglas por fila y funciones RPC).
- `supabase/seed.sql`: zonas y mesas de ejemplo.
- Con la CLI de Supabase: `supabase link` y luego `supabase db push`.

## Carpetas
- `apps/`: las cuatro vistas. `shared/`: carta, dinero, tipos y la capa de datos (`datos-prueba.ts` y `datos-supabase.ts` cumplen la misma interfaz).
- `prototipo/`: el prototipo original del cliente, tal cual (`node prototipo/build.mjs`). Ya está portado a `apps/mesa`; se deja como referencia.

## Estado
Fase 1 (interfaz completa con datos de prueba). Para probarla: `npm run dev` y abrir en pestañas distintas:

- `/mesa/?mesa=12`: el cliente (carta, pedido, cuenta, Pago Móvil, timbre).
- `/mesonero/`: elige a Pedro, Luis o María.
- `/caja/`: elige a Carla.
- `/admin/`: personal, mesas y mesonero de cada una, agotados, QR imprimibles, tasa y reinicio de los datos de prueba.

Lo que se hace en una pestaña aparece en las demás al momento. Con `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` las mismas pantallas usan la base real (fase 2); además hay que desplegar la función `supabase/functions/crear-personal` para que el admin cree usuarios.
