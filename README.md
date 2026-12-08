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
- `prototipo/`: el prototipo original del cliente, tal cual (`node prototipo/build.mjs`). Se porta a `apps/mesa` en la fase 1.

## Estado
Fase 0 (kit). Las vistas son esqueletos que ya funcionan con datos de prueba; la fase 1 les da el diseño completo.
Valores legales y de pago de ejemplo, marcados `LEGAL: confirmar con el local`.
