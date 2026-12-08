# Ingeniería inversa del mock "Pide desde tu mesa" · Republic Beer Garden

Fuente: `https://foodparkpzo.github.io/BRGarden/` (repo `foodparkpzo/BRGarden`, commit `06bbd96`, un solo `index.html` de 277.716 bytes y 2.831 líneas).
Fecha del análisis: 3 de noviembre de 2026.

Este documento describe el mock de punta a punta: arquitectura, datos, estado, reglas de negocio, cada pantalla y sus estados, accesibilidad y defectos encontrados. El código fuente completo está en `src/`, dividido por responsabilidad, y `node build.mjs` lo vuelve a armar **byte a byte idéntico** al original (verificado con `cmp`, SHA-256 `7595b97d66688f0a…`).

---

## 1. Arquitectura

| Capa | Cómo está hecha |
|---|---|
| Entrega | Un archivo HTML autocontenido para GitHub Pages. Sin red, sin dependencias, sin almacenamiento del navegador. 2 imágenes en base64 (logo PNG 292×276, foto JPG 720×908). |
| Estructura | 7 "capítulos" como pestañas ARIA (`role=tablist/tab/tabpanel`). La pestaña activa se refleja en el hash (`#c1`…`#c7`) con `history.replaceState`. |
| Estilo | CSS plano con custom properties, mobile first, 3 cortes: 640, 900 px y `max-height:700px`. |
| Lógica | Un IIFE en modo estricto. Helpers `$`/`$$`. Render con plantillas de texto + `innerHTML`, todo escapado con `esc()`. Delegación de eventos por contenedor. |
| Estado | Objeto `store` en memoria + pub/sub (`emit(what)` / `onChange(fn)`). Los capítulos 2, 3 y 4 comparten el mismo estado: lo que pasa en uno se ve en los otros. |
| Render diferido | `lazyView(panelId, chapterId, render)`: un capítulo oculto no se redibuja; se redibuja al abrirse (evento `chapter`). |
| Movimiento | CSS transitions/keyframes + `requestAnimationFrame` en c1. `prefers-reduced-motion` respetado en CSS (bloque global) y en JS (`reduceMQ`). |

### Mapa de archivos (fuente reconstruida)

```
src/
  manifest.json                 orden de ensamblado
  shell/01-head.html            doctype, meta, favicon SVG, comentario de estado, <style>
  styles/00-tokens-base.css     :root, reset, ruido de pizarra, foco, .sr-only
  styles/01-cabecera.css        .top, .brand, .wa, .tabs, .tab
  styles/10-c1-historia.css     .story, .stage, .clock, .scene, .beats, .cta, .toast
  styles/02-comunes.css         segundo :root, .ic, .chap, .btn, .link, .card, .tbl-view
  styles/20-c2-menu.css         .phone, .scr-*, .vf, menú, carrito, hojas, pago, seguimiento
  styles/30-c3-cocina-barra.css .kd-*, .tk (comanda), .dl (para entregar), agotados
  styles/40-c4-panel.css        .ad-*, .tile, gráfico por hora, mapa de calor, barras
  styles/60-c6-c7.css           propuesta (.inc, .tl, .paper, .stamp) y quiénes somos (.us-*)
  styles/90-reduced-motion.css  colapso global de animaciones
  shell/02-body-open.html       noscript, cabecera, pestañas, <main>, h1 oculto
  markup/c1…c7.html             marcado de cada capítulo
  shell/03-body-close.html      </main>, toast global, <script>, apertura del IIFE
  js/00-nucleo.js               CONFIG, toast, alto de cabecera, WhatsApp, pestañas, data-goto
  js/10-c1-historia.js          reloj, escenas, punto de luz, IntersectionObserver
  js/20-datos-estado.js         dinero, store, carta (CATS/ITEMS), carrito, pedidos, muestras
  js/25-ui-compartida.js        clock(), hhmm(), lazyView(), sprite de íconos
  js/30-c2-menu.js              flujo del cliente
  js/40-c3-cocina-barra.js      KDS
  js/50-c4-panel.js             panel del dueño
  js/60-c6-c7-arranque.js       WhatsApp de contacto, animaciones de entrada, arranque por hash
  shell/04-end.html             cierre del IIFE y del documento
  assets/                       logo-republic-beer-garden.png, equipo-brindis.jpg
data/carta.json                 carta extraída (16 categorías, 75 productos) con tools/extraer-datos.mjs
```

---

## 2. Configuración y modelo de datos

```js
CONFIG = {
  whatsappNumber: '',  whatsappMessage: 'Hola, quiero reservar una mesa en Republic Beer Garden.',
  contactNumber: '',   contactMessage: 'Hola, vi la propuesta de Pide desde tu mesa y quiero conversar.',
  rate: 981,           // Bs por US$1 (demo, editable)
  tables: 30           // mesas de la demo, 3 zonas de 10
};

store = {
  rate: 981, cur: 'USD',            // moneda en que se muestran los precios
  table: null,                      // mesa de la sesión
  cart: [ { key, id, qty, variant, choice, addons:[], notes } ],
  orders: [ Order ], soldOut: Set<id>, seq: 100
};

Order = {
  id, table, mine, sample, seed, createdAt, total /*USD*/, paidIn: 'USD'|'VES',
  st: { [Estación]: { lines:[{st,text,qty,note,prod}], status:'nuevo'|'prep'|'listo', startedAt, readyAt } },
  readyAt, deliveredAt
};

Category = { id, name, short, ic /*símbolo*/, st /*estación por defecto*/ };
Item = { id: cat+'-'+slug(name), cat, name, price, desc,
         day?: 0-6, parts?: [[Estación, texto]], opts?: [{id,label,choices,pre?}],
         variants?: [{label, price}], addons?: [{id,label,price}], hl?: texto destacado };
```

### Carta (resumen, detalle en `data/carta.json`)
16 categorías, 75 productos, precios en USD tal como los entregó el local.

| Categoría | Estación | Ítems | Particularidades |
|---|---|---|---|
| Promos de la semana | Cocina | 7 | Una por día (`day` 0-6). Solo se puede pedir la de hoy; las demás muestran "Solo el <día>". |
| Combos | Cocina | 6 | `parts` reparte líneas a varias estaciones. Combos 1, 2, 4, 5 eligen "Refrescos" o "Cervezas". |
| Parrillas | Parrilla | 2 | |
| Club House | Cocina | 2 | |
| Burger Ship | Cocina | 1 | Opción "Papas fritas con Queso / Tocineta". |
| Súper hamburguesas | Cocina | 6 | Extra "papas" +$2,99. 3 con destacado (`hl`). |
| Snacks / Ensaladas | Cocina | 7 / 1 | |
| Pizzas / Calzone | Pizzas | 5 / 3 | |
| Cerveza | Barra | 7 | `variants`: Tobo de 10 / Unidad. |
| Bebidas | Barra | 8 | Incluye tragos de whisky y ron, Breeze. |
| Whiskey / Rones (servicios) | Barra | 8 / 6 | Botellas. |
| Vinos / Descorche | Barra | 3 / 3 | |

---

## 3. Reglas de negocio (funciones clave)

| Regla | Implementación |
|---|---|
| Disponibilidad | `isAvailable(it) = !soldOut.has(id) && (day == null || day === TODAY)`; `TODAY = new Date().getDay()` del dispositivo. |
| Precio unitario | `unitOf(line)`: precio de la variante o base + extras; redondeo `r2` a 2 decimales. |
| Clave de línea | `id|variante|opción|extras ordenados|nota`: mismo producto con mismas opciones suma cantidad. Cantidad 1 a 99. |
| Formato | USD `$8.90` (entero sin decimales salvo `full`); Bs `Bs. 8.730,90` (punto de miles, coma decimal). |
| Conversión | `money(usd) = cur==='USD' ? fmtUsd : fmtBs(usd*rate)`. Precios base siempre en USD. |
| Reparto a estaciones | `kdsLines(line)`: cada `part` va a su estación; los combos anteponen el nombre; el extra de papas va a Cocina. |
| Estado por estación | `nuevo → prep (startedAt) → listo (readyAt)`. El pedido está listo cuando todas sus estaciones lo están. |
| Etapa para el cliente | `orderStage`: 0 Recibido, 1 Preparando (alguna estación empezó), 2 En camino (todas listas), 3 Entregado. |
| Demora | Comanda no lista con `now - createdAt ≥ 8 min` → clase `late` + etiqueta "Demorado". |
| Pedido de prueba | 4 presets rotativos en mesa aleatoria 1-30. 3 pedidos semilla al cargar (mesas 4, 21, 9). |
| Zona | `zoneOf(n) = min(3, floor((n-1)/10)+1)`. |

### Eventos del estado
`cart`, `cur`, `rate`, `soldout`, `orders`, `table` + `CustomEvent('chapter', {detail:'cN'})` en `document`.

| Evento | Quién reacciona |
|---|---|
| `cart` | Barra del carrito, controles de cada producto, hoja del carrito abierta. |
| `cur`, `rate`, `soldout` | Menú (re-render), pago. Agotados (c3). Panel (c4) con `rate`. |
| `orders` | Seguimiento (c2), KDS (c3, con aviso y sonido si hay pedido nuevo), panel (c4). |

---

## 4. Pantallas, de punta a punta

### Global
- **Cabecera fija**: logo (46 px de alto) + título "Pide desde tu mesa" / "Propuesta para Republic Beer Garden" (desde 640 px) + botón WhatsApp verde "Reserva tu mesa aquí" (si no hay número, muestra un aviso). Debajo, 7 pestañas en píldora con scroll horizontal; "QR de mesa" deshabilitada con "pronto".
- `--hdr` se mide con `ResizeObserver` para posicionar lo fijo.
- Toast global inferior centrado (3,2 s).
- Fondo: pizarra `#1B1815` con halo amarillo radial y ruido SVG fijo.

### c1 · 12:01 am (historia)
- Escenario fijo (`--stage-h: clamp(280px,44svh,440px)`) con reloj neón (11:58 pm → 12:01 am, avanza de a un minuto cada 240 ms) e ilustración SVG a tiza (filtro `feTurbulence` + `feDisplacementMap`): mesa con 3 personas y vasos, escalera, barra arriba con bombillos, globo "¿otra ronda?", QR sobre la mesa.
- 4 "beats" de texto; un `IntersectionObserver` decide el beat activo. Beat 3: reloj naranja, vasos vacíos, punto de luz que no llega a la barra. Beat 4: ruta directa mesa → barra y vasos llenos. CTA "Ver cómo se pide desde la mesa" → c2.
- Escritorio (≥900): dos columnas, escena fija a la izquierda.

### c2 · Menú (flujo del cliente)
Marco: en escritorio, columna izquierda con título "Así pide tu mesa", pasos 1-4 (con `aria-current="step"`) y rótulo "Demo: el pago es simulado"; a la derecha un teléfono de 392 px con borde de 10 px y radio 44. En móvil, el "teléfono" ocupa todo el ancho, con altura `100svh - cabecera - 46px` y scroll interno.

1. **Mesa** (`#scr-scan`): título "Escanea el QR de tu mesa"; visor con QR ilustrativo generado (21×21, semilla fija), esquinas amarillas y línea de barrido animada; botón "Simular escaneo" (entra a mesa 12 tras 1,1 s); separador "o escribe tu número de mesa"; campo numérico (1-2 dígitos, 1-30) + "Entrar"; error en `role=alert`; nota "Demo con mesas del 1 al 30. Datos ilustrativos." Al entrar: capa "✓ Mesa N" y paso al menú a los 850 ms.
2. **Menú** (`#scr-menu`): chip "Mesa 12 · cambiar" (vuelve al paso 1); conmutador `$ / Bs`; buscador (normaliza acentos, busca en nombre, descripción y categoría; muestra "N resultados" o "No encontramos…"); carril de 16 categorías con scroll-spy; tarjeta "Promo de hoy, <día>" con borde punteado; carrusel "Destacados" (3 tarjetas de color hueso/amarillo/naranja); secciones por categoría con subtítulos especiales (promos, hamburguesas, cerveza). Cada producto: nombre, descripción, precio ("Desde" si tiene variantes) y control: `+` circular, o paso `− n +` si ya está en el carrito, o insignia "Agotado"/"Solo el <día>". Barra inferior: "Tu pedido está vacío / N productos", total, botón "Ver pedido".
3. **Hoja de producto** (diálogo modal inferior): nombre, descripción, precio unitario; "Presentación" (radios), opción del combo (radios), "Extras" (checkbox con precio), "Notas para la cocina o la barra" (máx. 140), cantidad y "Agregar · $X". Trampa de foco, `Esc`, clic fuera cierra y devuelve el foco.
4. **Hoja del carrito**: "Tu pedido · Mesa N", líneas con opciones/nota, precio y paso ±, total en USD + "Bs. X a tasa R", "Continuar al pago".
5. **Pago** (`#scr-pay`): "Volver al menú", aviso "Pasarela simulada…", resumen (siempre en USD), conmutador "Dólares / Bolívares", monto grande + equivalente, **campo editable "Tasa del día: Bs. [981] por US$1"**, botón "Pagar $X (simulado)" → "Procesando…" 1,1 s → crea el pedido (`mine:true`), vacía el carrito, va a seguimiento.
6. **Seguimiento** (`#scr-track`): título según etapa ("Pedido recibido", "Preparando tu pedido", "Va camino a tu mesa", "Buen provecho"), "Pedido #N para la mesa M", línea de tiempo de 4 pasos con hora y ayuda, nota "El estado cambia cuando la cocina y la barra lo actualizan", "Verlo en Cocina y barra" y "Hacer otro pedido".

### c3 · Cocina y barra (KDS)
- Filtro "Pantalla de": Todas, Cocina, Parrilla, Pizzas, Barra, con contador de pendientes. Botones "Pedido de prueba" y "Sonido: apagado/encendido" (dos tonos con WebAudio, 880 y 1175 Hz).
- "Para entregar": tarjetas amarillas por pedido listo ("Mesa N", "Listo hace mm:ss", estaciones, botón "Entregado a la mesa").
- "En preparación": comandas de papel hueso con borde inferior dentado (máscara cónica), franja superior por estado, "Mesa N", "Zona Z · Pedido #N", reloj mm:ss (se actualiza cada segundo sin redibujar), estación con ícono, píldora de estado, líneas "1× …" con notas resaltadas, botón "Empezar" / "Marcar listo" o "Listo. Falta: …". Las nuevas entran con animación `fresh`.
- "Agotados al instante": selector por categoría + "Marcar agotado"; chips para reactivar. El efecto se ve en el menú del cliente.
- "Lo que esta pantalla podría tener": lista con etiquetas "En la demo" / "Posible".
- Región `aria-live` anuncia "Llegó un pedido nuevo: mesa N".

### c4 · Panel del dueño
- Base ilustrativa: 12 horas (4 pm a 3 am) que suman $2.830, 96 pedidos, preparación 11:20, entrega 03:10, estaciones y top de productos. Los pedidos de la demo se suman.
- Tarjetas: "Ventas de la noche" (cifra grande en amarillo, equivalente en Bs, **tasa editable** que cambia el menú del cliente), 4 indicadores (Pedidos, Ticket promedio, Preparación, Entrega a la mesa).
- "Ventas por hora": barras HTML con cuadrícula cada 100, barras después de las 12 en amarillo, barra "Demo", lectura accesible al pasar/tocar/enfocar (deslizar el dedo en móvil), tabla gemela "Ver tabla".
- "Mesas que más venden": 3 zonas × 10 mesas, rampa de 5 tonos, punto en mesas con pedidos de la demo, tabla gemela.
- "Esta demo, en vivo", "Lo más pedido" (barras), "Comandas por estación", lista de funciones.

### c6 · Propuesta y c7 · Quiénes somos
- c6: 5 tarjetas de alcance, "De 14 a 21 días" con barra de tiempo animada, 3 fases, inversión en papel dentado con sello "Trabajo de calidad" ($900 en 3 partes, $0,20 por transacción), "Lo que necesitamos del local", "Cómo lo cuidamos", banda punteada con WhatsApp.
- c7: "Nueve personas. Una sola mesa.", ilustración de 9 personas con bombillos (animación escalonada), texto del colectivo, chips de disciplinas, foto con pie "Que ninguna ronda se quede sin pedir.", 3 valores y banda de contacto.

---

## 5. Accesibilidad que ya existe (conservar)
Pestañas con flechas/Home/End y `tabindex` itinerante · foco movido al título de cada pantalla del flujo · diálogos con `aria-modal`, trampa de foco, `Esc` y retorno de foco · `aria-live` en toasts, KDS y agotados · etiquetas ARIA en cada botón de cantidad ("Agregar otro Bacon Burger") · tablas gemelas con `caption` y `scope` · alternativas de texto por escena en c1 · `prefers-reduced-motion` en CSS y JS · objetivos táctiles de 44-56 px · inputs de 16 px.

---

## 6. Defectos y riesgos encontrados

| # | Tipo | Detalle |
|---|---|---|
| D1 | Legal | Precio por defecto en USD; los Bs dependen de un interruptor. |
| D2 | Legal | El cliente edita la tasa en la pantalla de pago (`#rate-in`). La tasa no tiene fecha ni fuente. |
| D3 | Legal | Sin desglose de IVA, servicio ni IGTF; sin comprobante; sin confirmación de mayoría de edad para alcohol; sin aviso de datos. |
| D4 | Lógica | Un producto marcado agotado después de estar en el carrito se puede pagar igual (no se valida al pagar). |
| D5 | Lógica | `TODAY` sale del reloj del teléfono y se fija al cargar: cerca de medianoche (justo la historia del mock) la promo del día puede quedar mal. Usar la hora del local (America/Caracas) y recalcular. |
| D6 | Navegación | No hay escucha de `hashchange`: cambiar el hash a mano no cambia de capítulo. |
| D7 | UX | Resumen de pago siempre en USD aunque el cliente eligió Bs. |
| D8 | UX | Doble scroll en móvil (página + teléfono) y poca altura útil bajo cabecera + pestañas + aviso. |
| D9 | UX | Quitar del carrito no tiene "Deshacer". |
| D10 | Diseño | Amarillo usado para acción, selección, "preparando", "listo" y "tu pedido"; naranja para demora, agotado y error. |
| D11 | Diseño | 38 tamaños de letra en px; textos de 11,5 a 12,5 px; placeholder con contraste 3,7:1. |
| D12 | Diseño | Valores sueltos fuera de tokens (`#14110F`, `#171412`, `#1C1815`, `#0C0A09`, `#FF9A6B`, rampa del mapa de calor, etc.) y dos bloques `:root`. |
