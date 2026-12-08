# Design system "Jardín de noche" · Republic Beer Garden

Plan para combinar lo mejor de las 6 referencias en un solo sistema, aplicado al flujo de pedido desde la mesa, a la pantalla de cocina y barra y al panel del dueño.

**Principio rector:** la marca la ponen el logo del local (insignia vintage crema con espigas y "BEER" en slab) y la noche del beer garden. Las referencias aportan oficio, no identidad: no se copia ningún layout, texto, foto ni color "de marca" de otra empresa.

---

## 1. Qué tomamos de cada referencia

| Referencia | Tomamos | No tomamos |
|---|---|---|
| **Growler** (Framer, taproom) | Base oscura verde botella, acento dorado de lager, display condensada alta (Big Shoulders), franja de metadatos con línea fina ("Abierto hasta las 4 am · Mesa 12 · Tasa BCV…"), botones rectos de radio corto, fotos cálidas con poco tratamiento. | Su copy, su foto de nave industrial, su CMS de cervezas. |
| **Hops Brewery** (Framer) | Sello circular inclinado para "Promo de hoy" (eco del logo), píldora de estado "Abierto / Cierra en 40 min", el uso del naranja como color de energía puntual. | Titulares retro en cursiva gruesa en todas partes (choca con la legibilidad nocturna), la paleta verde azulada. |
| **Qitchen** (Framer) | Filas de carta con línea de puntos hacia el precio, encabezados de sección con ornamento (◇───  CERVEZAS  ───◇), chips de categoría en mayúsculas pequeñas con borde fino, mucho aire editorial en desktop. | Serif finísima de lujo (no sirve en un teléfono de noche), fotos de sushi. |
| **QR MenuSlip** (Framer) | Arquitectura móvil del menú: buscador + "Limpiar", pestañas de categoría subrayadas, botón `+` circular con borde, barra de pedido flotante con total, recibo descargable con borde rasgado, botón "Llamar al mesonero", cejas en versalitas espaciadas. | Tema claro crema (de noche encandila), selector de moneda que oculta la moneda legal. |
| **QR Code Food Ordering** (Craftwork, Figma) | Cobertura completa del flujo: escaneo, carrito con nota por línea, resumen de pago con desglose, estados vacío y error, seguimiento con progreso, tokens como variables de Figma. | Rojo ramen, ilustraciones, promo de cumpleaños. |
| **CoreChef** (KDS, Figma) | Jerarquía de comanda: mesa y reloj enormes, franja de estado de alto contraste, carga por estación, colores de estado distintos de la marca. | Su tema oscuro genérico: se conserva la comanda de papel del mock, que es más de la casa. |
| **Mock actual** | Comanda de papel con borde dentado, ilustración a tiza de c1, reloj de medianoche, pasos 1-4, accesibilidad ya resuelta. | Amarillo como estado, 38 tamaños de letra, valores sueltos. |

---

## 2. Fundamentos

### 2.1 Color (solo tema oscuro en v1; tokens listos para un tema claro futuro)

```css
:root {
  /* Primitivas: no usar directo en componentes */
  --bottle-950:#0B110E; --bottle-900:#101713; --bottle-850:#16201B; --bottle-800:#1D2A23; --bottle-700:#26352D;
  --bottle-500:#6B7C72; --cream-50:#F3EBDD; --cream-100:#F1E6D2; --cream-300:#B9B3A4; --cream-400:#9A958A;
  --lager-400:#F0C25E; --lager-500:#E8B23F; --lager-600:#C9922A; --malt-900:#1A1407; --ink-900:#22180E; --ink-600:#5E4D3B;

  /* Semánticos */
  --bg:var(--bottle-900);          --bg-deep:var(--bottle-950);
  --surface:var(--bottle-850);     --surface-2:var(--bottle-800);   --surface-3:var(--bottle-700);
  --text:var(--cream-50);          --text-muted:var(--cream-300);   --text-subtle:var(--cream-400);
  --border:rgba(243,235,221,.12);  --border-strong:var(--bottle-500);
  --accent:var(--lager-500);       --accent-hover:var(--lager-400); --accent-press:var(--lager-600);
  --on-accent:var(--malt-900);
  --paper:var(--cream-100);        --on-paper:var(--ink-900);       --on-paper-muted:var(--ink-600);
  --focus:var(--lager-400);        --focus-halo:rgba(240,194,94,.35);
  --scrim:rgba(5,8,6,.66);

  /* Estados (nunca el acento) */
  --status-success:#7ACB94; --status-success-ink:#1F6B3A;   /* listo, entregado, pagado */
  --status-warning:#F2994A; --status-warning-ink:#8A4A0B;   /* demorado, IGTF, aviso */
  --status-danger:#F07A6E;  --status-danger-ink:#A3271C;    /* agotado, error, falta */
  --status-info:#8DB9E6;    --status-info-ink:#1F4F86;      /* nuevo, en curso */
  /* -ink = versión para texto sobre --paper */
}
```

Contraste verificado (WCAG 2.x): texto 15,4:1 sobre `--bg`; muted 8,7:1; subtle 5,0:1 incluso sobre `--surface-2`; acento 9,4:1 sobre `--bg`; texto sobre acento 9,5:1; tinta sobre papel 14,1:1; estados ≥ 5,4:1 sobre `--surface-2` y versiones `-ink` ≥ 5,3:1 sobre papel; `--border-strong` 3,4:1 sobre `--surface-2` (borde de controles).

**Reglas:** el dorado es solo acción principal, selección activa y marca. Los precios van en `--text` con peso, no en dorado. Rampa del mapa de calor: 5 pasos de `--surface-2` a `--accent` (es un dato, no un estado).

### 2.2 Tipografía (3 familias con roles cerrados, OFL, autoalojadas en woff2, subconjunto latino)

| Token | Familia | Uso |
|---|---|---|
| `--font-display` | Big Shoulders Display 700/800 | Títulos, reloj, mesa en comanda, totales |
| `--font-accent` | Fraunces itálica 600 (opsz alto) | Solo cejas emotivas: "Promo de hoy", "Buen provecho", sello, cita de c7 |
| `--font-body` | Inter 400/500/600 (variable) | Todo lo demás |

| Escala | Valor | Familia / peso / caja |
|---|---|---|
| `--fs-display-xl` | clamp(64px, 16vw, 128px) / .9 | display 800, MAYÚSCULAS, tracking -.01em (reloj, hero c1) |
| `--fs-display-l` | clamp(44px, 10vw, 80px) / .92 | display 800, MAYÚSCULAS (títulos de capítulo) |
| `--fs-display-m` | clamp(32px, 7vw, 44px) / .95 | display 700, MAYÚSCULAS (título de pantalla: "Tu pedido") |
| `--fs-display-s` | 26px / 1 | display 700, MAYÚSCULAS, tracking .01em (secciones de carta, "Mesa 12" en comanda) |
| `--fs-accent` | clamp(20px, 4.6vw, 26px) / 1.15 | accent itálica 600 |
| `--fs-body-l` | 18px / 1.5 | body 400 (lead) |
| `--fs-body` | 16px / 1.5 | body 400 (descripciones, inputs) |
| `--fs-body-s` | 14px / 1.45 | body 400 (ayudas, notas) |
| `--fs-label` | 15px / 1.2 | body 600 (botones secundarios, chips, nombres en listas) |
| `--fs-caption` | 13px / 1.3 | body 600, MAYÚSCULAS, tracking .08em (cejas, metadatos) |
| `--fs-price` | 17px / 1 | body 600, `tabular-nums` |
| `--fs-total` | clamp(36px, 9vw, 48px) / 1 | display 800, `tabular-nums` |

Nombre de producto: body 600 17px (no display: se lee mejor en listas largas). Mínimo absoluto: 13px.

### 2.3 Espaciado, radios, sombras, capas

```css
--sp-1:4px; --sp-2:8px; --sp-3:12px; --sp-4:16px; --sp-5:20px; --sp-6:24px; --sp-7:32px; --sp-8:40px; --sp-9:48px; --sp-10:64px; --sp-11:80px;
--r-xs:6px; --r-sm:10px; --r-md:14px; --r-lg:20px; --r-xl:28px; --r-pill:999px;
--shadow-1: inset 0 1px 0 rgba(243,235,221,.04), 0 1px 2px rgba(0,0,0,.4);
--shadow-2: inset 0 1px 0 rgba(243,235,221,.05), 0 12px 32px rgba(0,0,0,.45);
--shadow-sheet: 0 -18px 48px rgba(0,0,0,.55);
--z-sticky:20; --z-bar:25; --z-sheet:30; --z-toast:40; --z-modal:50;
--tap:44px; --tap-l:52px; --max:1180px; --gutter:clamp(16px, 4vw, 32px);
```

### 2.4 Movimiento

```css
--dur-fast:140ms; --dur:240ms; --dur-slow:420ms;
--ease-standard:cubic-bezier(.2,0,0,1); --ease-enter:cubic-bezier(.2,.8,.2,1); --ease-exit:cubic-bezier(.4,0,1,1);
```
Feedback, no espectáculo, salvo c1 (historia). Solo `transform` y `opacity`. `prefers-reduced-motion` colapsa duraciones y desactiva el barrido del QR, el reloj animado y la ruta del punto de luz (en JS).

### 2.5 Iconografía
Sprite propio `<symbol id="i-*">`, 24×24, `stroke: currentColor`, trazo 1,75, puntas redondeadas. Se conservan los 12 de categoría y se agregan: `i-bell` (llamar al mesonero), `i-receipt`, `i-id` (edad), `i-info`, `i-undo`, `i-clock`, `i-check`, `i-alert`, `i-wifi-off`, `i-card`, `i-phone-pay`, `i-cash`. Ícono solo donde ayuda a escanear o actuar (categorías, acciones), nunca en cada título.

### 2.6 Recursos de marca
- Logo crema (PNG actual; pedir el vectorial al local).
- Ornamento de sección: `◇` + línea de 1px `--border-strong` a ambos lados (de Qitchen).
- Sello circular rotado -8° con borde doble (de Hops, en eco al sol del logo) para "Promo de hoy".
- Papel con borde dentado (del mock) para comandas, recibo y la propuesta.
- Grano sutil (ruido SVG al 6%) solo en `--bg`, nunca sobre superficies de lectura.
- Ilustración a tiza de c1 y c7 recoloreada a `--text` / `--text-muted` / `--accent`.

---

## 3. Componentes

| Componente | Spec | Origen | Reemplaza |
|---|---|---|---|
| `Button` primario | Alto 52, padding 0 24, radio `--r-sm`, `--accent`/`--on-accent`, body 600 16. Estados: hover `--accent-hover`; press `scale(.98)` en la etiqueta; foco anillo 3px `--focus` + halo; deshabilitado `--surface-3` + `--text-subtle`; cargando con spinner y texto "Procesando"; éxito momentáneo con check. | Growler | `.btn.primary`, `.cta` |
| `Button` secundario / fantasma | Borde 1.5px `--border-strong` / sin borde, texto `--text`. | Growler | `.btn` |
| `IconButton` | 44×44 circular, borde 1.5px `--border-strong`; variante rellena `--accent` para `+`. | QR MenuSlip | `.add`, `.stp`, `.sh-x` |
| `Stepper` | `−` · número tabular · `+`, 44px. | Mock | `.stepper` |
| `Chip` de categoría | Alto 40, pill, caption MAYÚSCULAS, borde fino; activo: subrayado `--accent` 2px + texto `--text` (no relleno). | Qitchen + MenuSlip | `.cat` |
| `SegmentedControl` | Pill, 2-3 opciones, activa en `--surface-3` con texto `--text`. | Propio | `.cur`, `.seg` |
| `MetaStrip` | Línea fina arriba, items en caption separados por `·`. | Growler | nuevo |
| `StatusPill` | Punto + texto, color de estado. "Abierto hasta las 4 am" (hora desde `CONFIG.horario`), "Agotado", "Demorado". | Hops | `.it-tag`, `.pill`, `.tk-late` |
| `MenuRow` | Nombre (body 600 17) · línea de puntos · precio Bs (fs-price) con referencia USD debajo (caption, `--text-subtle`); descripción body-s muted 2 líneas máx.; control a la derecha; separador 1px `--border`. | Qitchen + MenuSlip | `.it` |
| `SectionHeader` | Ornamento ◇── TÍTULO ──◇ en display-s, subtítulo body-s. | Qitchen | `.sec-h` |
| `PromoStamp` | Tarjeta `--surface-2` con sello circular rotado ("Hoy, martes"), nombre display-s, precio. | Hops | `.today` |
| `FeaturedCard` | 200×168, `--surface-2`, borde fino, kicker en accent itálica, nombre display-s. Sin fondos amarillo/naranja. | Propio | `.hl` |
| `SearchField` | 48px, radio `--r-md`, ícono, botón "Limpiar" cuando hay texto. | MenuSlip | `.mn-search` |
| `OrderBar` | Flotante, margen 12px, radio `--r-lg`, `--surface-3`, sombra 2: "N productos" + total Bs + ref USD + botón "Ver pedido". | MenuSlip | `.cartbar` |
| `Sheet` | Hoja inferior, radio `--r-xl` arriba, asa 36×4, `--surface`, entrada 420ms `--ease-enter`, salida 240ms `--ease-exit`, `--scrim`. Desktop ≥900: diálogo centrado 480px. | Mock | `.sheet` |
| `OptionRow` | Radio/checkbox 48px, borde fino, seleccionado borde `--accent` + fondo `--surface-2`. | Mock | `.opt` |
| `PriceBreakdown` | Filas: Subtotal, IVA (o "IVA incluido"), Servicio 10% (si aplica), IGTF 3% (si aplica), Total. Total en fs-total, equivalente USD debajo, pie con tasa BCV y fecha. | Craftwork | `.tot`, `.pay-sum` |
| `RateFooter` | Caption: "Tasa BCV · lun 3/11/2026 · Bs. 981,00 por US$1". Solo lectura para el cliente. | Legal | `#rate-in` (cliente) |
| `AgeCheckSheet` | Hoja: ícono `i-id`, "Este producto tiene alcohol", texto de una línea, "Sí, confirmo" / "Mejor sin alcohol". Una vez por sesión de mesa. | Legal | nuevo |
| `Timeline` | 4 pasos, punto 28px, línea 2px; hecho `--status-success`, actual halo `--status-info`. | Craftwork | `.trk` |
| `Receipt` | Papel dentado: local, RIF (placeholder del local), mesa, fecha/hora, líneas, desglose, total Bs, ref USD, tasa. Botón "Guardar comprobante" (PNG o imprimir). | MenuSlip + mock | nuevo |
| `CallWaiter` | Botón fantasma con `i-bell` en la cabecera del menú y en seguimiento; confirma con toast "Avisamos a tu mesonero". | MenuSlip | nuevo |
| `Ticket` (KDS) | Papel dentado; franja superior 6px por estado; "MESA 21" display-s 30px + reloj display 28 tabular; estación + StatusPill; líneas body 600 17; nota sobre `--status-warning` al 18%; flag "Verificar edad" en Barra; botón de ancho completo 52px en `--on-paper`. | CoreChef + mock | `.tk` |
| `StationLoad` | Chips de filtro con contador y barra mínima de carga. | CoreChef | `.kd-chip` |
| `KpiTile`, `BarChart`, `HeatGrid` | Del mock, con tokens: cifras display, etiquetas caption, barras `--text-subtle` y destacadas `--accent`, tabla gemela. | Mock | `.tile`, `.hc-*`, `.hm` |
| `Toast` | `--surface-3`, texto `--text`, ícono de estado, 3s, `aria-live`. Variante con "Deshacer". | Propio | `.toast`, `.p-toast` |
| `EmptyState` | Ícono, una frase, una acción. | Craftwork | `.empty`, `.kd-none` |

---

## 4. Aplicación al flujo (c2)

```
[Cabecera de mesa]  logo pequeño · MESA 12 (cambiar) · StatusPill "Abierto hasta las 4 am" (CONFIG.horario) · CallWaiter
[MetaStrip]         Tasa BCV · lun 3/11 · Bs. 981,00 = US$1          (siempre visible, solo lectura)
[SearchField]       + Chips de categoría subrayados (scroll-spy)
[PromoStamp]        sello "HOY · MARTES"
[Destacados]        FeaturedCard × 3
[Carta]             SectionHeader ◇ + MenuRow con precio Bs y ref USD
[OrderBar]          flotante
  → Sheet de producto (opciones · extras · nota · cantidad · AgeCheckSheet si alcohol)
  → Tu pedido (pantalla completa): líneas con Stepper y Deshacer · PriceBreakdown · "Ir a pagar"
  → Pago: método (Pago móvil · Tarjeta · Efectivo en caja · Divisas) · IGTF solo si aplica ·
          "¿Necesitas factura con RIF?" (opcional, colapsado) · aviso de datos · "Pagar Bs. X"
  → Seguimiento: Timeline · Receipt · CallWaiter · "Pedir otra ronda" (repite bebidas)
```

En escritorio el marco de teléfono se conserva (es una demo para el dueño), con la columna de pasos a la izquierda. En móvil desaparece el marco: el flujo ocupa la página, la cabecera de la propuesta se compacta a una barra de 56px y la barra de pestañas se oculta mientras se está en el flujo (se vuelve con un botón "Capítulos"). Así se elimina el doble scroll.

## 5. Aplicación al resto
- **c1**: reloj en display-xl con brillo `--accent` (beat 3 en `--status-warning`), tiza en `--text`, fondo `--bg` con grano. Textos en display-l + body-l.
- **c3**: Ticket y StationLoad; "Para entregar" en `--surface-2` con borde izquierdo `--status-success` (deja de ser amarillo).
- **c4**: tasa del día con fecha y fuente ("Tasa BCV del día") como única entrada editable; KPI con cifras display; gráfico con tokens.
- **c6 / c7**: grillas editoriales con aire de Qitchen, MetaStrip, la inversión en papel dentado, sello de Hops en lugar del sello rojo, banda final sin borde punteado amarillo (fondo `--surface-2`).
