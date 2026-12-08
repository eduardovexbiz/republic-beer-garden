# Republic Beer Garden · Pide desde tu mesa

Prototipo móvil para pedir y pagar desde la mesa (Republic Beer Garden, Puerto Ordaz). HTML, CSS y JS sin dependencias ni almacenamiento del navegador.

## En línea
https://republic-beer-garden-mesa.vercel.app (abre la app; agrega `?mesa=12` para elegir mesa). El mock original queda en `/propuesta/`. Cada push a `main` se publica en Vercel.

## Armar
Requisito: Node 18 o superior.

```
node build.mjs
```

- `dist/app/index.html?mesa=12`: la app (un solo archivo, fotos en `dist/app/img/`).
- `dist/index.html`: el mock original, reconstruido idéntico byte a byte (SHA-256 7595b97d66688f0a…).
- `dist/estudio/analisis.html`: análisis de las sesiones del estudio de usabilidad.

## Estructura
- `src/shared/`: lógica común (carta, carrito, pedidos). `src/app/`: la app. `src/estudio/`: el análisis.
- `data/carta.json`: la carta. `referencia/`: referencia visual aprobada.
- `docs/`: `APP-MESA.md` (comportamiento y parámetros de demo), `USABILIDAD.md`, `EVALUACION-HEURISTICA.md`, `FOTOS.md` (créditos), `DESIGN-SYSTEM.md`, `INGENIERIA-INVERSA.md`.

## Verificar
`bash tools/verificar-todo.sh` corre build, contraste, 86 pruebas de flujo y auditoría de pantallas (usa Microsoft Edge en modo headless).

Los valores legales y de pago son de ejemplo, marcados `// LEGAL: confirmar con el local`.
