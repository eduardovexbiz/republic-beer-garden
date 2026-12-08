
  /* =====================================================================
     FOTOS DE REFERENCIA, FAVORITOS Y AHORRO DE COMBOS
     Fotos de Unsplash con licencia libre (ver img/fotos.json). Son de referencia,
     no de los platos del local: la vista del producto lo dice.
     ===================================================================== */
  const FOTO_DIR = 'img/';
  const FOTO_CATEGORIA = {
    promos: null, combos: 'combo', parrillas: 'parrilla', clubhouse: 'club', burgership: 'hamburguesa',
    hamburguesas: 'hamburguesa', snacks: 'alitas', ensaladas: 'ensalada', pizzas: 'pizza', calzone: 'calzone',
    cerveza: 'cerveza', bebidas: null, whiskey: 'whisky', rones: 'ron', vinos: 'vino', descorche: null
  };
  const FOTO_PRODUCTO = {
    'hamburguesas-davidson-burger': 'hamburguesa-gourmet', 'hamburguesas-victoria-s-burger': 'hamburguesa-gourmet',
    'snacks-dedos-de-mozzarella': 'tequenos', 'snacks-racion-de-tequenos': 'tequenos',
    'snacks-racion-papas-fritas': 'papas', 'snacks-papas-fritas-con-queso-y-tocineta': 'papas',
    'combos-combo-3': 'club', 'combos-combo-6': 'parrilla',
    'bebidas-breeze-ice-vodka': 'mojito', 'bebidas-trago-de-whisky-8-anos': 'whisky', 'bebidas-trago-de-whisky-12-anos': 'whisky',
    'bebidas-trago-de-ron': 'ron', 'bebidas-trago-de-ron-premium': 'ron',
    'descorche-descorche-ron': 'ron', 'descorche-descorche-whiskey': 'whisky', 'descorche-descorche-de-vino': 'vino'
  };
  const FOTO_PROMO_DIA = ['hamburguesa', 'calzone', 'pizza', 'pizza', 'alitas', 'mojito', 'cerveza'];   // domingo a sábado
  /* Refrescos y jugos no tienen foto: mejor sin imagen que con una que no corresponde */
  function fotoDe(it) {
    if (FOTO_PRODUCTO[it.id]) return FOTO_PRODUCTO[it.id];
    if (it.cat === 'promos') return FOTO_PROMO_DIA[it.day];
    return FOTO_CATEGORIA[it.cat] || null;
  }
  /* <img> con carga diferida y aparición suave (la clase "cargada" la pone un único escucha) */
  function foto(clave, tam, alt, cls, extra) {
    if (!clave) return '';
    const src = FOTO_DIR + clave + (tam === 'chica' ? '-480' : '') + '.webp';
    return '<img class="foto' + (cls ? ' ' + cls : '') + '" src="' + src + '" alt="' + esc(alt || '') + '"' +
      (tam === 'chica' ? ' width="480" height="360"' : tam === 'hero' ? ' width="720" height="1040"' : ' width="900" height="600"') +
      (tam === 'hero' ? ' fetchpriority="high"' : ' loading="lazy"') + ' decoding="async"' + (extra || '') + '>';
  }
  document.addEventListener('load', e => { if (e.target.classList && e.target.classList.contains('foto')) e.target.classList.add('cargada'); }, true);
  document.addEventListener('error', e => { if (e.target.classList && e.target.classList.contains('foto')) e.target.classList.add('sin-foto'); }, true);

  /* Favoritos de la casa: los tres que la carta del local destaca, más tres de ejemplo. */
  CONFIG.favoritos = CONFIG.favoritos || [   // confirmar con el local
    'hamburguesas-bacon-burger', 'hamburguesas-davidson-burger', 'cerveza-polarcita',
    'parrillas-parrilla-mixta', 'hamburguesas-victoria-s-burger', 'snacks-racion-de-tequenos'
  ];
  const ETIQUETA_FAV = {
    'hamburguesas-bacon-burger': 'Nunca falla', 'hamburguesas-davidson-burger': 'La consentida de la casa',
    'hamburguesas-victoria-s-burger': 'Esto es gourmet'
  };

  /* Ahorro de cada combo frente a pedir lo mismo por separado, con los precios de la carta (bebidas: refrescos) */
  const COMPONENTES = {
    'combos-combo-1': [['hamburguesas-bacon-burger', 1], ['pizzas-margarita', 1], ['snacks-racion-papas-fritas', 1], ['bebidas-refresco', 2]],
    'combos-combo-2': [['hamburguesas-cheese-burger', 2], ['snacks-racion-papas-fritas', 1], ['bebidas-refresco', 2]],
    'combos-combo-3': [['clubhouse-tradicional', 1], ['hamburguesas-davidson-burger', 1], ['bebidas-refresco', 2]],
    'combos-combo-4': [['hamburguesas-cesar-burger', 2], ['snacks-racion-papas-fritas', 1], ['bebidas-refresco', 2]],
    'combos-combo-5': [['hamburguesas-bacon-burger', 2], ['snacks-racion-papas-fritas', 1], ['bebidas-refresco', 2]],
    'combos-combo-6': [['parrillas-parrilla-mixta', 1], ['snacks-racion-de-tequenos', 1], ['snacks-dedos-de-mozzarella', 1], ['cerveza-polarcita', 1, 'Tobo de 10']]
  };
  function ahorroDe(it) {
    const c = COMPONENTES[it.id]; if (!c) return 0;
    const separado = c.reduce((s, [id, n, variante]) => {
      const p = ITEM[id]; if (!p) return NaN;
      return s + n * (variante ? p.variants.find(v => v.label === variante).price : p.price);
    }, 0);
    return isNaN(separado) ? 0 : r2(Math.max(0, separado - it.price));
  }
  const resumenCombo = it => (it.desc || '').replace(/\b0(\d)\s/g, '$1 ').replace(/\s*\+\s*/g, ', ').replace(/, ([^,]+)$/, ' y $1') + '.';
