# App "Pide desde tu mesa" (iteración final del prototipo)

Salida: `dist/app/index.html` (un solo archivo, sin dependencias, sin almacenamiento del navegador). Se arma con `node build.mjs`, que también reconstruye la propuesta (`dist/index.html`, idéntica al original).

## Abrirla
`dist/app/index.html?mesa=12` (lo que abrirá el QR de cada mesa). Sin `mesa`, o con una que no existe, pide el número.

## Cómo se comporta
**Volver y botón atrás del teléfono**
- Cada pantalla es una entrada del historial. Cada hoja (producto, edad, Pago móvil, confirmaciones) suma la suya: atrás cierra la hoja, no saca de la pantalla.
- "Volver" retrocede en el historial cuando la pantalla anterior es la de destino; nunca deja callejones sin salida (Seguimiento tiene "Volver a la carta"; Tu pedido vacío enlaza al pedido en curso).
- La URL siempre dice la mesa actual, aunque se llegue por atrás a una entrada vieja.

**No empezar desde cero**
- Hoja de producto: si se cierra sin agregar (X, Esc, atrás, tocar fuera o cancelar la edad), al reabrirla recupera presentación, opciones, extras, cantidad y nota.
- Carta: al volver desde el pedido conserva la posición y la búsqueda abierta.
- Pagar: conserva medio de pago, datos de la factura y si estaba abierta. El RIF se normaliza (J-12345678-9, V-12345678) y el nombre se limpia de espacios.
- Tu pedido: cada línea se edita en la misma hoja ("Editar"), sin quitar y volver a agregar. Si queda igual a otra línea, se unen.
- Cambiar de mesa: "Volver sin cambiar"; el pedido sin pagar se mantiene y avisa de los pedidos que ya van a la mesa anterior.

**Cancelar**
- Quitar productos: "Deshacer" 5 s (también desde "Quitar del pedido" en la hoja de edición). El foco vuelve a la línea recuperada.
- Confirmación de edad: atrás, Esc o tocar fuera cancelan sin agregar. "Ver bebidas sin alcohol" lleva a Bebidas.
- Pago móvil: muestra los datos del local con "Copiar" y "Cancelar" antes de cobrar.
- Pago en curso: "Cancelar pago"; salir de la pantalla también lo cancela. En ambos casos: "No se cobró nada".
- Pedido: se puede cancelar, con confirmación, mientras la cocina y la barra no empiezan (20 s en la demo). Si empiezan mientras se decide, no se cancela y se avisa.

**Otros estados**
- Varios pedidos por mesa: lista en Seguimiento, aviso del pedido en curso en la carta, comprobante por pedido.
- Algo se agota mientras se paga: vuelve a Tu pedido con el motivo. "Pedir otra ronda" no agrega lo agotado y lo dice.
- Tope de 99 por línea. Mesonero no repite el aviso en menos de un minuto.
- Medios: Pago móvil, tarjeta de débito y dólares en efectivo (no se ofrece efectivo en bolívares). Débito y dólares se cobran en la mesa: Seguimiento y Comprobante no dicen "Pagado".
- Factura (opcional): nombre o razón social y RIF o cédula. Vacíos, se paga sin factura; si se llena uno, se piden los dos. El comprobante muestra "Factura a" y el RIF.

**Carta con fotos**
- Bienvenida con foto a sangre; banner de la promo del día con foto.
- "Favoritos de la casa" (`CONFIG.favoritos`, lista de ejemplo por confirmar con el local) y "Combos que convienen": el ahorro se calcula con los precios de la carta frente a pedir lo mismo por separado (bebidas: refrescos).
- Vista del producto con su foto de referencia. Desde una tarjeta, la foto viaja hasta la hoja (View Transitions; sin soporte o con movimiento reducido, la hoja sube como siempre).
- Las filas de la carta siguen sin foto, como en la referencia aprobada. Fotos y créditos: `docs/FOTOS.md`.

**Mis pedidos**
- Historial de la visita con filtros: Todos, En curso, Pagados, Cancelados. Se abre desde la carta ("Mis pedidos") y desde el seguimiento. Sin almacenamiento: se borra al cerrar la página, y la pantalla lo dice.

**Tasa**: solo dice "de hoy" si `CONFIG.tasa.fecha` es la fecha de hoy en Caracas; si no, muestra su fecha.

## Parámetros solo para la demo y las pruebas
| Parámetro | Efecto |
|---|---|
| `dia=0..6` | Fija el día de la promo (0 domingo). Por defecto, el día en America/Caracas. |
| `agotado=id1,id2` | Marca productos agotados (ids de `data/carta.json`, p. ej. `hamburguesas-cheese-burger`). |
| `fallo=1` | El primer intento de pago falla con el error recuperable. |
| `igtf=1` | Activa el IGTF del 3 % para previsualizarlo. |
| `demo=1` | Muestra "Demo: avanzar el pedido" (también visible con movimiento reducido, cuando el temporizador se apaga). |

## Valores de ejemplo por confirmar con el local
En `src/app/js/00-config.js`, marcados `// LEGAL: confirmar con el local`: tasa BCV y fecha, servicio 10 %, IVA incluido, IGTF, hora de cierre, RIF del local y los datos de Pago móvil (banco, teléfono, RIF).

## Estudio de usabilidad
- Guía completa (plan, guion, consentimiento, tareas, cuestionarios, informe): `docs/USABILIDAD.md`.
- Modo estudio en el teléfono de prueba: `dist/app/index.html?mesa=12&dia=2&estudio=1` (pestaña "Estudio" en el borde izquierdo).
- Análisis de las sesiones: `dist/estudio/analisis.html`.

## Revisar antes de entregar
`bash tools/verificar-todo.sh` corre todo lo de abajo y termina en "TODO EN VERDE" o "HAY FALLAS".
```
node build.mjs
node tools/contraste.mjs
node tools/captura.mjs "file:///.../dist/app/index.html?mesa=12&dia=2#inicio" _p.png --jsfile tools/pruebas-flujo.js --wait 0
node tools/captura.mjs "file:///.../dist/app/index.html?mesa=12&dia=2#inicio" _a.png --w 390 --jsfile tools/auditoria-vistas.js
bash tools/capturas-final.sh
```
- `tools/pruebas-flujo.js`: 86 pruebas de punta a punta (atrás, borradores, edición, cancelaciones, varios pedidos, agotados, edad por mesa).
- `tools/auditoria-vistas.js`: scroll horizontal y doble, texto bajo 13 px, objetivos táctiles bajo 44 px, controles sin nombre, campos sin etiqueta, ids repetidos, raya larga y exclamaciones, en todas las pantallas y hojas.
- `tools/captura.mjs`: capturas por CDP con `--w`, `--js`, `--jsfile`, `--medir`, `--print` y `--reducido`.
