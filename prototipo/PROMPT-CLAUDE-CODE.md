# Prompt para Claude Code · Rediseño "Pide desde tu mesa" · Republic Beer Garden

> Copia todo lo que está dentro del bloque y pégalo en una sesión nueva de Claude Code, abierta en la carpeta `brgarden-fuente/` (descomprimida del zip). Los documentos que el prompt menciona están en `docs/`.

````text
Actúa como un Senior Frontend Engineer, UI/UX Designer y Creative Developer especializado en
apps web de restaurantes, design systems y accesibilidad. Vas a rediseñar "Pide desde tu mesa",
la demo de pedidos y pagos por QR para Republic Beer Garden, un beer garden de Puerto Ordaz,
Venezuela. El producto: el cliente escanea el QR de su mesa, pide, paga y sigue su pedido;
cocina y barra reciben las comandas por estación; el dueño ve la noche en un panel.

=====================================================================
0. CONTEXTO DE LA CARPETA (léelo antes de tocar nada)
=====================================================================
- src/                    Código del mock original, dividido por responsabilidad.
- src/manifest.json       Orden de ensamblado.
- build.mjs               `node build.mjs` arma dist/index.html. HOY reproduce el original
                          byte a byte (compruébalo: es tu línea base).
- data/carta.json         Carta real del local: 16 categorías, 75 productos, precios en USD.
- docs/INGENIERIA-INVERSA.md  Arquitectura, datos, reglas, cada pantalla, a11y y defectos D1-D12.
- docs/DESIGN-SYSTEM.md   Design system "Jardín de noche": tokens, tipografía, componentes y
                          cómo se aplica a cada capítulo. ES LA REFERENCIA VISUAL.
Lee los dos documentos completos. Después responde en 10 líneas qué entendiste y qué vas a
hacer primero. No escribas código hasta terminar esa lectura.

=====================================================================
1. OBJETIVO
=====================================================================
Reconstruir el mock completo (c1 a c7, con foco en c2 · Menú) aplicando el design system
"Jardín de noche", corrigiendo los defectos D1-D12 y cumpliendo los requisitos legales de la
sección 6, SIN cambiar la arquitectura de información ni la lógica de la demo.

"No rediseñes la página ni introduzcas una estética diferente. Tu objetivo es reproducir la
dirección visual, estructura, composición y jerarquía de la referencia, adaptándola únicamente
al negocio y contenido proporcionados."

Aquí "la referencia" son dos cosas a la vez:
(a) Estructura, flujo, jerarquía y comportamiento: el mock en src/ (docs/INGENIERIA-INVERSA.md).
(b) Lenguaje visual: docs/DESIGN-SYSTEM.md (síntesis de Growler, Hops Brewery, Qitchen,
    QR MenuSlip, el kit QR Food Ordering de Craftwork y CoreChef).
No inventes una tercera estética. No agregues secciones, capítulos ni funciones que no estén en
(a) o en las secciones 5 y 6 de este prompt.

=====================================================================
2. STACK Y ARQUITECTURA
=====================================================================
- Mantén el stack: HTML + CSS + JavaScript vanilla, sin frameworks, sin npm en runtime, sin
  almacenamiento del navegador. Entrega final: dist/index.html autocontenido para GitHub Pages.
  Motivo: es una demo que se abre desde un enlace, en un teléfono, en un local con internet
  irregular. React/Next no aporta nada aquí.
- build.mjs solo puede usar módulos de Node (fs, path, url). Extiéndelo para:
  1) inyectar fuentes woff2 desde src/assets/fonts como data URI (ya soporta {{asset:...}}),
  2) avisar si dist/index.html pasa de 450 KB.
- Reorganiza el JS de forma que siga funcionando dentro de un solo IIFE (el build concatena):
    js/00-nucleo.js          CONFIG (incluye CONFIG.legal), helpers, toast, pestañas, router por hash
    js/05-tokens-runtime.js  lectura de tokens que JS necesita (duraciones, reduced motion)
    js/10-c1-historia.js
    js/20-datos-estado.js    store, carta, carrito, pedidos, reglas legales (precios, desglose)
    js/22-dinero.js          formatos Bs/USD, tasa, desglose IVA/servicio/IGTF
    js/25-ui-compartida.js   sprite, Sheet, Toast (con Deshacer), EmptyState, utilidades
    js/30-c2-menu.js         mesa, menú, hojas, tu pedido, pago, seguimiento, recibo
    js/40-c3-cocina-barra.js
    js/50-c4-panel.js
    js/60-c6-c7-arranque.js
  Actualiza src/manifest.json con el orden nuevo.
- CSS:
    styles/00-tokens.css       UN solo :root con TODOS los tokens de docs/DESIGN-SYSTEM.md §2
    styles/01-fuentes.css      @font-face (font-display: swap) + pilas de respaldo
    styles/02-base.css         reset, body, foco, .sr-only, grano del fondo
    styles/03-componentes.css  Button, IconButton, Stepper, Chip, SegmentedControl, MetaStrip,
                               StatusPill, SectionHeader, Sheet, OptionRow, Toast, EmptyState,
                               Receipt, Ticket, KpiTile
    styles/10…60-<capítulo>.css  solo layout y composición de cada capítulo
    styles/90-reduced-motion.css
  Regla: fuera de 00-tokens.css no puede haber ningún hex, rgb(), px de color/tamaño de
  letra/radio/sombra/duración. Excepción documentada: datos SVG inline.
- Fuentes (OFL, autoalojadas, nada se pide a terceros en runtime): Big Shoulders Display 700 y
  800, Fraunces itálica 600, Inter variable (400-600). Solo subconjuntos latin y latin-ext en
  woff2. Si no puedes descargarlas en esta sesión, deja @font-face preparados, usa las pilas de
  respaldo ("Arial Narrow", "Roboto Condensed", system-ui / Georgia / system-ui) y avísame.
- Íconos: sprite propio <symbol id="i-*"> 24×24, stroke currentColor 1,75, puntas redondeadas.
  Agrega los de docs/DESIGN-SYSTEM.md §2.5 en el mismo estilo. Ninguna librería de íconos.
- Assets: logo crema existente (src/assets/logo-republic-beer-garden.png) y foto del equipo.
  No agregues fotos de stock. Sin fotos de productos (el local no las entregó): la carta se
  sostiene con tipografía.

=====================================================================
3. CONTRATOS QUE NO SE ROMPEN
=====================================================================
- Ids que usa el JS (lista completa en docs/INGENIERIA-INVERSA.md y en el código). Si renombras
  uno, cambia todas sus referencias en el mismo commit.
- Atributos data-*: goto, wa, beat, in, cat, open, add, inc, dec, ctl, cur, close, q, li, op,
  pay-go, pay, s, adv, deliver, un, k, since, st, twin, r, c, d, go.
- Eventos: emit('cart'|'cur'|'rate'|'soldout'|'orders'|'table') y CustomEvent('chapter').
- Datos de la carta: nombres, precios, días de promo, variantes, extras y combos tal cual.
  Solo puedes normalizar la presentación (mayúsculas, signos) en la capa de vista.
- Accesibilidad existente (docs §5): pestañas ARIA con teclado, foco al título de cada pantalla,
  diálogos con trampa de foco y Esc, aria-live, tablas gemelas, reduced motion en CSS y JS.

=====================================================================
4. DESIGN SYSTEM "JARDÍN DE NOCHE" (resumen operativo; el detalle está en docs/DESIGN-SYSTEM.md)
=====================================================================
Dirección: noche de beer garden, cálida y sobria. Oscuro verde botella, dorado de lager como
único acento de acción, crema del logo para el texto, comanda de papel como objeto de la casa.
Sofisticación por contención: pocas familias con roles claros, mucho aire en lo editorial,
densidad útil en cocina y panel.

Color (semánticos):
  --bg #101713 · --bg-deep #0B110E · --surface #16201B · --surface-2 #1D2A23 · --surface-3 #26352D
  --text #F3EBDD · --text-muted #B9B3A4 · --text-subtle #9A958A
  --border rgba(243,235,221,.12) · --border-strong #6B7C72
  --accent #E8B23F · --accent-hover #F0C25E · --accent-press #C9922A · --on-accent #1A1407
  --paper #F1E6D2 · --on-paper #22180E · --on-paper-muted #5E4D3B
  --focus #F0C25E · --focus-halo rgba(240,194,94,.35) · --scrim rgba(5,8,6,.66)
  Estados: success #7ACB94 (ink #1F6B3A) · warning #F2994A (ink #8A4A0B) ·
           danger #F07A6E (ink #A3271C) · info #8DB9E6 (ink #1F4F86)
  Reglas: el acento NUNCA es un estado. Precios en --text, no en dorado. Una sola página, un
  solo tema (oscuro). Nada de fondos amarillos o naranjas en tarjetas.

Tipografía:
  display Big Shoulders Display (MAYÚSCULAS): xl clamp(64px,16vw,128px)/.9 · l clamp(44px,10vw,80px)/.92
    · m clamp(32px,7vw,44px)/.95 · s 26px/1
  accent Fraunces itálica 600 clamp(20px,4.6vw,26px)/1.15, SOLO para cejas emotivas
  body Inter: l 18/1.5 · base 16/1.5 · s 14/1.45 · label 600 15/1.2 ·
    caption 600 13/1.3 MAYÚSCULAS tracking .08em · price 600 17 tabular · total display 800
    clamp(36px,9vw,48px) tabular
  Mínimo 13px. Inputs 16px. Nombre de producto: Inter 600 17px.

Espaciado 4-8-12-16-20-24-32-40-48-64-80 · radios 6/10/14/20/28/pill · sombras shadow-1,
shadow-2, shadow-sheet · z 20/25/30/40/50 · tap 44 y 52 · max 1180 · gutter clamp(16px,4vw,32px)
Movimiento: 140/240/420 ms; ease-standard (.2,0,0,1), enter (.2,.8,.2,1), exit (.4,0,1,1).

Componentes y de dónde sale cada uno (spec completa en docs §3):
  Button (Growler: alto 52, radio 10, primario dorado, estados hover/press/foco/disabled/
  cargando/éxito) · IconButton 44 circular con borde (MenuSlip) · Stepper · Chip de categoría
  subrayado en caption (Qitchen + MenuSlip) · SegmentedControl · MetaStrip con línea fina y "·"
  (Growler) · StatusPill con punto (Hops) · SectionHeader con ornamento ◇── TÍTULO ──◇
  (Qitchen) · MenuRow con línea de puntos al precio (Qitchen) · PromoStamp con sello circular
  rotado -8° (Hops) · FeaturedCard en --surface-2 · SearchField con "Limpiar" (MenuSlip) ·
  OrderBar flotante (MenuSlip) · Sheet inferior / diálogo centrado ≥900px · OptionRow ·
  PriceBreakdown (Craftwork) · RateFooter · AgeCheckSheet · Timeline (Craftwork) · Receipt de
  papel dentado (MenuSlip + mock) · CallWaiter (MenuSlip) · Ticket KDS (CoreChef + papel del
  mock) · StationLoad (CoreChef) · KpiTile/BarChart/HeatGrid (mock) · Toast con Deshacer ·
  EmptyState.

=====================================================================
5. CAMBIOS DE FLUJO EN c2 · MENÚ (además de aplicar el sistema)
=====================================================================
Móvil (<900px): sin marco de teléfono. Al entrar a c2 la cabecera de la propuesta se compacta a
56px y las pestañas se ocultan; un botón "Capítulos" las devuelve. Un solo scroll.
Escritorio (≥900px): se conserva el marco de teléfono de 392px y la columna de pasos 1-4.

Secuencia:
1. Mesa: visor QR con esquinas en --accent, barrido (sin barrido con reduced motion),
   "Simular escaneo", "o escribe tu número de mesa", error claro: "Ese número de mesa no existe.
   Las mesas van del 1 al 30."
2. Menú: cabecera de mesa (logo pequeño · MESA 12 · cambiar · StatusPill "Abierto hasta las 4 am", tomado de
   CONFIG.horario = { abre: '16:00', cierra: '04:00' } (ilustrativo: es el rango del panel del mock;
   // LEGAL/NEGOCIO: confirmar con el local) · CallWaiter "Llamar al mesonero") · MetaStrip con la tasa BCV del día (solo lectura) ·
   SearchField · chips de categoría con scroll-spy · PromoStamp "HOY · <DÍA>" · Destacados ·
   carta con SectionHeader y MenuRow · OrderBar flotante.
3. Hoja de producto: igual al mock + AgeCheckSheet la primera vez que se agrega algo con alcohol.
4. Tu pedido (PANTALLA, ya no hoja): líneas editables, quitar con Toast "Quitaste X ·
   Deshacer", PriceBreakdown, botón "Ir a pagar". Si un producto se agotó mientras estaba en el
   pedido, márcalo "Se agotó" y no dejes pagar hasta quitarlo (corrige D4).
5. Pago: método ilustrativo (Pago móvil, Tarjeta, Efectivo en caja, Divisas); el total no
   cambia por método; si CONFIG.legal.igtf y el método es Divisas, aparece la línea IGTF 3% con
   una frase de explicación; "¿Necesitas factura con RIF?" colapsado y opcional; aviso corto
   "Cómo usamos tus datos"; botón "Pagar Bs. X"; estados cargando, éxito y error recuperable
   ("No se pudo completar el pago. No se cobró nada. Intenta de nuevo."). Rótulo "Demo: pago
   simulado" siempre visible. El resumen respeta la moneda elegida (corrige D7).
6. Seguimiento: Timeline con hora; Receipt de papel con local, mesa, fecha y hora, líneas,
   desglose, total en Bs, referencia USD, tasa y "Demo: comprobante ilustrativo, no es una
   factura fiscal"; "Guardar comprobante" (window.print con hoja de estilos de impresión);
   CallWaiter; "Pedir otra ronda" (vuelve a agregar las bebidas del último pedido y abre Tu
   pedido); "Hacer otro pedido".
Corrige además D5 (día de la promo con la hora de America/Caracas, recalculado al abrir el menú)
y D6 (escucha hashchange).

=====================================================================
6. REQUISITOS LEGALES (Venezuela) · implementarlos configurables en CONFIG.legal
=====================================================================
CONFIG.legal = {
  monedaPrincipal: 'VES',
  tasa: { valor: 981, fecha: '2026-11-03', fuente: 'BCV' },   // ilustrativa en la demo
  ivaIncluido: true,       // LEGAL: verificar con el local
  servicio: 0,             // 0 o 0.10 · LEGAL: verificar
  igtf: false,             // 3% en pagos en divisas si el local es sujeto pasivo especial · verificar
  facturaOpcional: true,
  edadMinimaAlcohol: 18
};
- L1 Precio principal en bolívares; USD como referencia debajo, en --text-subtle. El conmutador
  $ / Bs solo cambia el orden, nunca oculta los Bs.
- L2 Solo tasa BCV, con fecha y fuente a la vista. El cliente NO puede editarla: elimina
  #rate-in del pago. Se edita únicamente en c4, etiquetada "Tasa BCV del día" + fecha.
- L3 Mismo total para cualquier método de pago (sin recargos), salvo IGTF si aplica y explicado.
- L4/L5/L7 IVA, servicio e IGTF visibles en Tu pedido y en Pago, antes de pagar. La propina
  voluntaria, si se muestra, empieza en 0 y nunca viene preseleccionada.
- L6 El comprobante muestra monto en Bs, referencia en divisas y tasa aplicada.
- L8 Alcohol: marca `alcohol: true` en cerveza, bebidas alcohólicas, whiskey, rones, vinos,
  descorche, promos de viernes y sábado, Combo 6 y los combos 1, 2, 4, 5 cuando eligen
  "Cervezas". AgeCheckSheet una vez por sesión de mesa: "Este producto tiene alcohol. Confirma
  que quien lo va a tomar es mayor de 18 años." · "Sí, confirmo" / "Mejor sin alcohol". En la
  comanda de Barra: etiqueta "Verificar edad al entregar".
- L9 No pidas datos personales obligatorios. Si piden factura, di para qué es el RIF o la
  cédula en la misma línea.
- Marca con un comentario `// LEGAL: verificar con el asesor del local` cada valor dudoso.
- No escribas en la interfaz citas de leyes ni artículos: la UI explica, no sermonea.

=====================================================================
7. c1, c3, c4, c6, c7
=====================================================================
Aplica docs/DESIGN-SYSTEM.md §5 sin cambiar contenido ni orden:
- c1: reloj display-xl con brillo --accent (beat 3 en --status-warning), tiza en tokens.
- c3: Ticket de papel con franja de estado (nuevo info, preparando --text-muted, listo success,
  demorado warning), mesa y reloj grandes, StationLoad en el filtro, "Para entregar" en
  --surface-2 con borde izquierdo success, flag de edad en Barra, agotados con StatusPill danger.
- c4: KPI con cifras display, gráfico y mapa de calor con tokens (rampa --surface-2 → --accent),
  tasa BCV con fecha como única entrada editable, totales en Bs con referencia USD.
- c6/c7: grillas editoriales, MetaStrip, inversión en papel dentado, sello circular en lugar del
  sello rojo, bandas finales en --surface-2.

=====================================================================
8. REGLAS DE IMPLEMENTACIÓN
=====================================================================
HTML semántico; componentes reutilizables (una clase base + modificadores, sin duplicar CSS);
cero valores sueltos; tokens para color, tipografía, espaciado, radios, sombras, capas y
movimiento; contraste AA en todo (verifícalo con un script de contraste en Node sin
dependencias y deja el script en tools/); objetivos táctiles ≥44px; texto ≥13px; inputs 16px;
foco visible en todo control; solo transform y opacity en animaciones; IntersectionObserver en
vez de listeners de scroll crudos para entradas; reduced motion también en setInterval,
requestAnimationFrame, barrido del QR y reloj; textos en español de Venezuela con tuteo, sin
em-dash, sin exclamaciones en serie, sin datos de relleno; un mismo intent, una sola etiqueta
("Agregar", "Ver pedido", "Ir a pagar", "Pagar", "Llamar al mesonero"); rótulos "Demo" y "Datos
ilustrativos" visibles donde ya estaban; sin dependencias nuevas sin preguntarme.

=====================================================================
9. FIDELIDAD A LA REFERENCIA
=====================================================================
- Respeta la composición y el orden de cada capítulo del mock: mismas secciones, mismos pasos,
  mismos textos (salvo los cambios pedidos en 5, 6 y 7).
- Respeta las proporciones: escenario fijo de c1 (~44svh en móvil, 2 columnas ≥900px), marco de
  teléfono de 392px en escritorio, grillas de c3 (auto-fill 250px), c4 (12 columnas ≥900px),
  c6/c7 (12 columnas y áreas actuales).
- Respeta la jerarquía: un solo foco por pantalla (título de pantalla > contenido > acción).
- Respeta el spacing y las alineaciones del sistema (escala de 4px, gutter, max 1180px).
- Respeta los tamaños relativos: reloj > títulos de capítulo > títulos de pantalla > secciones.
- Respeta colores, tipografía, bordes, radios, sombras y formas de docs/DESIGN-SYSTEM.md, sin
  variaciones "a ojo".
- Respeta los objetos de la casa: comanda y recibo de papel dentado, tiza de c1 y c7, logo crema.
- Respeta la densidad: aire en c1/c6/c7, lectura cómoda en c2, densidad útil en c3/c4.
- Respeta el ritmo entre secciones: 64-80px en editorial, 24-32px dentro de c2, 16-22px en KDS.
- No conviertas nada en plantilla genérica: nada de hero centrado con 3 tarjetas, gradientes
  morados, glassmorphism, emojis o íconos en cada título.

=====================================================================
10. FASES Y FORMA DE TRABAJO
=====================================================================
F0 Línea base: `node build.mjs` + `cmp dist/index.html` contra el original. Captura c1-c7 a 390,
   834 y 1440px con Playwright (si está disponible) en tools/capturas/antes/.
F1 Tokens + fuentes + base: un solo :root, cero valores sueltos. La página debe verse casi igual.
F2 Componentes en styles/03-componentes.css y utilidades JS compartidas.
F3 c2 completo (sección 5) + legal (sección 6).
F4 c3 y c4.  F5 c1, c6, c7.  F6 Pulido: movimiento, impresión del recibo, peso ≤450KB.
Al cerrar cada fase: build, capturas en tools/capturas/<fase>/, checklist de la sección 11 y un
resumen de 5 líneas con lo hecho y lo pendiente. Espera mi OK antes de la siguiente fase.
Si algo de este prompt contradice los documentos, pregúntame una sola cosa concreta.

=====================================================================
11. VERIFICACIÓN FINAL (pásala antes de decir "listo")
=====================================================================
[ ] dist/index.html se abre local sin red y en GitHub Pages; ≤450KB.
[ ] grep de hex/rgb/px de diseño fuera de 00-tokens.css = 0 (salvo SVG documentados).
[ ] Contraste AA en todas las combinaciones nuevas (script en tools/).
[ ] Precio principal en Bs en menú, pedido, pago, recibo y panel; USD como referencia.
[ ] Tasa BCV con fecha visible; el cliente no puede editarla.
[ ] Desglose antes de pagar; total igual en todos los métodos (IGTF solo si aplica).
[ ] Confirmación de edad una vez; "Verificar edad" en comanda de Barra.
[ ] Producto agotado dentro del pedido bloquea el pago hasta quitarlo.
[ ] Promo del día con hora de Caracas; hashchange funciona.
[ ] Recorrido completo con teclado y con lector de pantalla (VoiceOver o NVDA) sin bloqueos.
[ ] Reduced motion detiene barrido, reloj, punto de luz y entradas.
[ ] Sin scroll horizontal ni doble scroll a 390, 834 y 1440px.
[ ] Acento dorado solo en acción, selección y marca; estados con sus colores.
[ ] Cero em-dash y cero datos de relleno en texto visible.
````
