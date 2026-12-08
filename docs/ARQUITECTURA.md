# Arquitectura

Documento completo (con diagramas): https://claude.ai/artifact/QrHcrWjS56WryJ54tgF9xV

## En corto
- **Frontend:** un solo sitio Vite + TypeScript con cuatro vistas. El cliente reutiliza el prototipo; los paneles usan Preact.
- **Backend:** Supabase. La lógica que importa vive en funciones SQL (`supabase/migrations`): el precio lo pone el servidor, el cliente entra con el código secreto del QR y el personal con su rol.
- **Tiempo real:** Supabase Realtime avisa a los paneles cuando cambia un pedido, un timbre, una tarea o un pago.
- **Hosting:** Vercel. Cada rama tiene vista previa; `main` publica.
- **Pagos:** Pago Móvil con referencia (y foto opcional), confirmado a mano por caja o mesonero.

## Fases
0. Kit y repositorio.
1. Las cuatro vistas con datos de prueba. Puerta: visto bueno del local.
2. Conectar Supabase. Puerta: Supabase, dominio y datos del local listos.
3. Piloto en una zona. Puerta: el local aprueba.
4. Extras: delivery, inventario, cocina y barra, reportes.
