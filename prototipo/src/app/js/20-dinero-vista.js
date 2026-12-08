
  /* =====================================================================
     DINERO Y TEXTOS DE LA CARTA PARA EL CLIENTE
     Todo monto sale de una función a partir del precio en USD y la tasa.
     ===================================================================== */
  const num = n => { const p = r2(n).toFixed(2).split('.'); return group(p[0]) + ',' + p[1]; };
  const bs = usd => 'Bs ' + num(usd * CONFIG.tasa.bs);                // Bs 8.730,90
  const refUsd = usd => 'US$ ' + num(usd);                  // US$ 8,90
  const fechaLocal = iso => iso.split('-').reverse().join('/');       // 10/11/2026
  const plural = (n, s, p) => n + ' ' + (n === 1 ? s : p);

  /* Día de la semana en Caracas (no el del teléfono). ?dia=0..6 solo para pruebas. */
  function diaCaracas() {
    const q = new URLSearchParams(location.search).get('dia');
    if (q !== null && /^[0-6]$/.test(q)) return +q;
    const w = new Intl.DateTimeFormat('en-US', { weekday: 'short', timeZone: 'America/Caracas' }).format(new Date());
    return ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(w);
  }
  const disponible = it => !store.soldOut.has(it.id) && (it.day == null || it.day === diaCaracas());

  /* Textos pensados para leerse en el teléfono (sin exclamaciones, medidas en g). */
  const NOMBRE = {
    'promos-02-calzone-peperoni': '2 calzones Peperoni',
    'promos-02-pizzas-margarita': '2 pizzas Margarita',
    'promos-pizza-margarita-vegetariana-pepsi-1-lt': 'Pizza Margarita, pizza Vegetariana y Pepsi de 1 L',
    'promos-tabla-snacks': 'Tabla de snacks',
    'promos-02-mojito-2x1': '2 mojitos al 2x1',
    'promos-02-tobos-02-mojito-de-regalo': '2 tobos y 2 mojitos de regalo',
    'promos-02-bacon-burger': '2 Bacon Burger'
  };
  const DESC = {
    'hamburguesas-cheese-burger': 'Carne y queso.',
    'hamburguesas-bacon-burger': 'Doble carne, queso y tocineta.',
    'hamburguesas-cesar-burger': 'Pollo crispy de 150 g con ensalada César.',
    'hamburguesas-davidson-burger': 'La consentida de la casa. Carne de 150 g, queso amarillo y vegetales.',
    'hamburguesas-crispy-burger': 'Pollo crispy, queso amarillo, tocineta y vegetales.',
    'hamburguesas-victoria-s-burger': 'Carne de 150 g, cebolla caramelizada y queso mozzarella.'
  };
  /* La tasa solo se llama "de hoy" si su fecha es la de hoy en Caracas; si no, se muestra su fecha. */
  const hoyIsoCaracas = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Caracas', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  const tasaEsDeHoy = () => CONFIG.tasa.fecha === hoyIsoCaracas();
  const etiquetaTasa = () => 'Tasa ' + CONFIG.tasa.fuente + (tasaEsDeHoy() ? ' de hoy' : ' del ' + fechaLocal(CONFIG.tasa.fecha));

  const SUBTITULO = {
    hamburguesas: 'Toca el nombre para agregar papas fritas por ' + refUsd(FRIES.price) + '.',
    cerveza: 'Por tobo de 10 o por unidad.'
  };
  const nombreDe = it => NOMBRE[it.id] || it.name;
  function descDe(it) {
    if (DESC[it.id]) return DESC[it.id];
    if (it.cat === 'cerveza') return 'Tobo de 10 o unidad.';
    return (it.desc || '').replace(/!/g, '.').replace(/\s*Grs?\b\.?/g, ' g').replace(/\.\./g, '.').replace(/\s+/g, ' ').trim();
  }
  const tieneEleccion = it => !!(it.variants || it.opts);   // obliga a elegir antes de agregar
  const precioDesde = it => it.variants ? Math.min.apply(null, it.variants.map(v => v.price)) : it.price;

  /* Subtotal, servicio, IGTF y total de un pedido, todo en USD con la regla vigente. */
  function totales(subtotalUsd, medio) {
    const servicio = r2(subtotalUsd * CONFIG.legal.servicio);
    const base = r2(subtotalUsd + servicio);
    const igtf = (CONFIG.legal.igtf && medio === 'divisas') ? r2(base * 0.03) : 0;
    return { subtotal: subtotalUsd, servicio: servicio, igtf: igtf, total: r2(base + igtf) };
  }
