
  /* =====================================================================
     2. CARTA
     ===================================================================== */
  const plainKey = id => [id, '', '', '', ''].join('|');
  const norm = s => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const lineasDe = id => store.cart.filter(l => l.id === id);
  /* Un producto se maneja con contador en la fila solo si no pide elegir y todas sus líneas son "simples". */
  const modoContador = it => !tieneEleccion(it) && lineasDe(it.id).length > 0 && lineasDe(it.id).every(l => l.key === plainKey(it.id));

  /* Ganchos que completa 70-hojas.js: abrir la hoja de producto y agregar con confirmación de edad. */
  const GANCHOS = {
    abrirProducto: null,
    agregar: d => sumar(d)                     // 70-hojas.js añade la confirmación de edad para productos con alcohol
  };

  /* Agrega respetando el tope por línea; avisa si se alcanzó */
  function sumar(d) {
    addToCart(d);
    let tope = false;
    store.cart.forEach(l => { if (l.qty > MAX_CANT) { l.qty = MAX_CANT; tope = true; } });
    if (tope) { emit('cart'); aviso('Puedes pedir hasta ' + MAX_CANT + ' de cada producto.'); }
    return !tope;
  }

  function filaDerecha(it) {
    const n = qtyOf(it.id), nom = nombreDe(it);
    if (!disponible(it)) return '<p class="p-agotado">' + ic('agotado') + 'Agotado hoy</p>';
    if (modoContador(it)) {
      return '<div class="contador" role="group" aria-label="' + esc(nom) + ' en tu pedido">' +
        botonCant('menos', it.id, 'Quitar uno, ' + nom, 'menos') + '<output aria-live="polite">' + n + '</output>' +
        botonCant('mas', it.id, n >= MAX_CANT ? 'Llegaste al máximo de ' + MAX_CANT + ', ' + nom : 'Agregar otro, ' + nom, 'mas', n >= MAX_CANT) + '</div>' +
        '<p class="p-bs">' + bs(it.price) + '</p><p class="p-ref">Ref. ' + refUsd(it.price) + '</p>';
    }
    const elige = tieneEleccion(it), desde = !!it.variants, p = precioDesde(it);
    return '<button type="button" class="precio-mas" data-a="' + (elige ? 'abrir' : 'agregar') + '" data-id="' + esc(it.id) + '" aria-label="' +
      esc((elige ? 'Elegir opciones de ' : 'Agregar ') + nom + ', ' + (desde ? 'desde ' : '') + bs(p)) + '">' + (desde ? 'Desde ' : '') + bs(p) +
      '<span class="mas-disco">' + ic('mas') + '</span></button>' +
      '<p class="p-ref">' + (desde ? 'Ref. desde ' : 'Ref. ') + refUsd(p) + '</p>' +
      (n ? '<p class="p-ref">' + n + ' en tu pedido</p>' : '');
  }

  function filaCarta(it) {
    const nom = nombreDe(it), desc = descDe(it), ok = disponible(it);
    return '<article class="prod' + (ok ? '' : ' prod-agotado') + '" data-id="' + esc(it.id) + '" data-txt="' + esc(norm(nom + ' ' + desc + ' ' + catOf(it).name)) + '">' +
      '<div class="p-txt"><h3 class="p-nombre">' +
      (ok ? '<button type="button" class="p-abrir" data-a="abrir" data-id="' + esc(it.id) + '">' + esc(nom) + '</button>' : esc(nom)) + '</h3>' +
      (desc ? '<p class="p-desc">' + esc(desc) + '</p>' : '') +
      (ok && ahorroDe(it) > 0 ? '<p class="p-ahorro"><b>Ahorras ' + bs(ahorroDe(it)) + '</b> frente a pedirlo por separado.</p>' : '') + '</div>' +
      '<div class="p-der">' + filaDerecha(it) + '</div></article>';
  }

  function promoHoy() { return ITEMS.find(it => it.cat === 'promos' && it.day === diaCaracas()); }
  function pieDePromo(it) {
    const nom = nombreDe(it);
    if (!disponible(it)) return '<p class="p-agotado">' + ic('agotado') + 'Agotado hoy</p>';
    const der = modoContador(it)
      ? '<div class="contador" role="group" aria-label="' + esc(nom) + ' en tu pedido">' + botonCant('menos', it.id, 'Quitar uno, ' + nom, 'menos') +
        '<output aria-live="polite">' + qtyOf(it.id) + '</output>' + botonCant('mas', it.id, 'Agregar otro, ' + nom, 'mas', qtyOf(it.id) >= MAX_CANT) + '</div>'
      : '<button type="button" class="precio-mas precio-mas-promo" data-a="agregar" data-id="' + esc(it.id) + '" aria-label="Agregar ' + esc(nom) + ', ' + bs(it.price) + '">' + bs(it.price) +
        '<span class="mas-disco">' + ic('mas') + '</span></button>';
    return '<p class="p-ref">Ref. ' + refUsd(it.price) + '</p>' + der;
  }
  function tarjetaPromo() {
    const it = promoHoy(); if (!it) return '';
    return '<section id="promos" class="promo' + (fotoDe(it) ? ' promo-con-foto' : '') + '" aria-labelledby="promo-t" data-id="' + esc(it.id) + '">' +
      (fotoDe(it) ? '<div class="promo-foto" aria-hidden="true">' + foto(fotoDe(it), 'chica', '', 'promo-img') + '</div>' : '') +
      '<p class="promo-pre">Promo de hoy, ' + DAYS[it.day] + '</p>' +
      '<h2 id="promo-t" class="promo-t">' + esc(nombreDe(it)) + '</h2><div class="promo-pie">' + pieDePromo(it) + '</div></section>';
  }

  /* ---- Tarjetas con foto (Favoritos y Ofertas) ---- */
  function controlTarjeta(it) {
    const nom = nombreDe(it);
    if (!disponible(it)) return '<p class="p-agotado">' + ic('agotado') + 'Agotado hoy</p>';
    if (modoContador(it)) {
      const n = qtyOf(it.id);
      return '<div class="contador" role="group" aria-label="' + esc(nom) + ' en tu pedido">' + botonCant('menos', it.id, 'Quitar uno, ' + nom, 'menos') +
        '<output aria-live="polite">' + n + '</output>' + botonCant('mas', it.id, 'Agregar otro, ' + nom, 'mas', n >= MAX_CANT) + '</div>';
    }
    const elige = tieneEleccion(it), desde = !!it.variants, p = precioDesde(it), n = qtyOf(it.id);
    return (n ? '<span class="tarjeta-en">' + n + ' en tu pedido</span>' : '') +
      '<button type="button" class="precio-mas" data-a="' + (elige ? 'abrir' : 'agregar') + '" data-id="' + esc(it.id) + '" aria-label="' +
      esc((elige ? 'Elegir opciones de ' : 'Agregar ') + nom + ', ' + (desde ? 'desde ' : '') + bs(p)) + '">' + (desde ? 'Desde ' : '') + bs(p) +
      '<span class="mas-disco">' + ic('mas') + '</span></button>';
  }
  function tarjeta(it, tipo) {
    const nom = nombreDe(it), ahorro = tipo === 'oferta' ? ahorroDe(it) : 0, ok = disponible(it);
    const eti = tipo === 'oferta' ? resumenCombo(it) : (ETIQUETA_FAV[it.id] || descDe(it));
    return '<article class="tarjeta' + (ok ? '' : ' tarjeta-agotada') + '" role="listitem" data-id="' + esc(it.id) + '">' +
      '<button type="button" class="tarjeta-abrir" data-a="abrir" data-id="' + esc(it.id) + '" aria-label="Ver ' + esc(nom) + (ahorro ? ', ahorras ' + bs(ahorro) : '') + '"' + (ok ? '' : ' disabled') + '>' +
      '<span class="tarjeta-media">' + foto(fotoDe(it), 'chica', '', 'tarjeta-img') +
      (ahorro ? '<span class="tarjeta-ahorro">Ahorras ' + bs(ahorro) + '</span>' : '') + '</span>' +
      '<span class="tarjeta-t">' + esc(nom) + '</span><span class="tarjeta-eti">' + esc(eti) + '</span>' +
      '<span class="tarjeta-ref p-ref">Ref. ' + (it.variants ? 'desde ' : '') + refUsd(precioDesde(it)) + '</span></button>' +
      '<div class="tarjeta-pie"><span class="tarjeta-acc">' + controlTarjeta(it) + '</span></div></article>';
  }
  function seccionesDestacadas() {
    const favs = CONFIG.favoritos.map(id => ITEM[id]).filter(Boolean);
    const ofertas = ITEMS.filter(it => it.cat === 'combos' && ahorroDe(it) > 0).sort((a, b) => ahorroDe(b) - ahorroDe(a));
    return (favs.length ? '<section id="favoritos" class="destacada" aria-labelledby="h-fav"><h2 id="h-fav" class="display sec-t">Favoritos de la casa</h2>' +
        '<p class="sec-sub">Recomendados por la casa.</p><div class="carrusel" role="list">' + favs.map(it => tarjeta(it, 'fav')).join('') + '</div></section>' : '') +
      (ofertas.length ? '<section id="ofertas" class="destacada" aria-labelledby="h-of"><h2 id="h-of" class="display sec-t">Combos que convienen</h2>' +
        '<p class="sec-sub">Lo mismo que pedirlo por separado, por menos.</p><div class="carrusel" role="list">' + ofertas.map(it => tarjeta(it, 'oferta')).join('') + '</div></section>' : '');
  }
  const zonaDe = el => !el ? 'prod' : el.closest('.tarjeta') ? 'tarjeta' : el.closest('.promo') ? 'promo' : 'prod';

  VISTAS.carta = {
    pintar() {
      const cats = CATS.filter(c => c.id !== 'promos' && ITEMS.some(i => i.cat === c.id));
      const tabs = ['promos', 'favoritos', 'ofertas'].concat(cats.map(c => c.id));
      const nombresTab = id => ({ promos: 'Promos', favoritos: 'Favoritos', ofertas: 'Ofertas' })[id] || CATS.find(c => c.id === id).short;
      return '<div class="vista carta"><h1 class="sr-only" data-foco>Carta de la mesa ' + store.table + '</h1>' +
        '<header class="ct-cab"><div class="ct-fila">' +
        '<button type="button" class="ct-mesa display" data-a="cambiar-mesa" aria-label="Mesa ' + store.table + '. Cambiar de mesa"><span>Mesa</span><span class="ct-n">' + store.table + '</span></button>' +
        '<div class="ct-acciones"><button type="button" class="btn btn-icono" data-a="buscar" aria-label="Buscar en la carta" aria-expanded="false" aria-controls="ct-buscar">' + ic('buscar') + '</button>' +
        '<button type="button" class="btn btn-chip" data-a="mesonero">' + ic('campana') + 'Mesonero</button></div></div>' +
        '<p class="ct-tasa">' + etiquetaTasa() + ': Bs ' + num(CONFIG.tasa.bs) + ' por US$ 1</p>' +
        '<div id="ct-activo">' + avisoPedidoActivo() + '</div>' +
        '<div id="ct-buscar" class="ct-buscar" hidden><label class="sr-only" for="q">Buscar en la carta</label>' +
        '<input id="q" class="campo" type="search" autocomplete="off" enterkeyhint="search" placeholder="Busca por nombre o categoría"><p id="q-res" class="campo-ayuda" aria-live="polite"></p></div></header>' +
        '<nav class="pestanas ct-tabs" aria-label="Categorías de la carta">' +
        tabs.map((id, i) => '<button type="button" class="pestana" data-a="ir-cat" data-cat="' + id + '"' + (i === 0 ? ' aria-current="true"' : '') + '>' + esc(nombresTab(id)) + '</button>').join('') + '</nav>' +
        '<div class="ct-cuerpo">' + tarjetaPromo() + seccionesDestacadas() +
        cats.map(c => '<section id="' + c.id + '" class="seccion" aria-labelledby="h-' + c.id + '"><h2 id="h-' + c.id + '" class="display sec-t">' + esc(c.short) + '</h2>' +
          (SUBTITULO[c.id] ? '<p class="sec-sub">' + esc(SUBTITULO[c.id]) + '</p>' : '') +
          ITEMS.filter(i => i.cat === c.id).sort((a, b) => disponible(b) - disponible(a)).map(filaCarta).join('') + '</section>').join('') +
        '<p id="q-vacio" class="sec-sub q-vacio" hidden></p></div>' +
        '<div id="barra" class="barra-pedido" role="region" aria-label="Resumen del pedido" hidden>' +
        '<p><span class="cuenta" id="barra-n"></span><span class="monto" id="barra-m"></span></p>' +
        '<button type="button" class="btn btn-principal" data-a="ver-pedido">Ver pedido</button></div></div>';
    },
    montar() {
      pintarBarra();
      app.onclick = alHacerClic;
      const q = $('#q');
      q.addEventListener('input', () => { estadoCarta.q = q.value; filtrar(q.value); });
      q.addEventListener('keydown', e => { if (e.key === 'Escape' && !hojaAbierta) { e.preventDefault(); cerrarBusqueda(true); } });
      if (estadoCarta.buscando) { abrirBusqueda(false); q.value = estadoCarta.q; filtrar(estadoCarta.q); }
      let tick = 0;
      const spy = () => { tick = 0; marcarActiva(); };
      onscroll = () => { if (!tick) tick = requestAnimationFrame(spy); };
      // Vuelve al mismo punto de la carta (por ejemplo, desde "Agregar algo más")
      if (estadoCarta.y) scrollTo(0, Math.min(estadoCarta.y, document.documentElement.scrollHeight));
      marcarActiva();
    },
    salir(destino) { if (destino !== 'mesa') estadoCarta.y = scrollY; }
  };
  const estadoCarta = { y: 0, q: '', buscando: false };

  /* Pedido en curso visible desde la carta, para volver al seguimiento sin perderse */
  const ESTADO_CORTO = [['recibido', 'Recibido'], ['preparando', 'Lo están preparando'], ['listo', 'Va camino a tu mesa']];
  function avisoPedidoActivo() {
    if (!misPedidos.length) return '';
    const lista = pedidosActivos(), p = lista[lista.length - 1];
    let activo = '';
    if (p) {
      const e = ESTADO_CORTO[Math.min(orderStage(p.order), 2)], otros = lista.length > 1 ? ' y ' + (lista.length - 1) + ' más' : '';
      activo = '<button type="button" class="ct-activo" data-a="ver-seguimiento" data-pedido="' + p.order.id + '">' +
        '<span class="ct-activo-t">Pedido ' + p.order.id + otros + '</span><span class="estado estado-' + e[0] + '">' + e[1] + '</span>' + ic('adelante', 'ct-activo-ic') + '</button>';
    }
    return '<div class="ct-mis">' + activo + '<button type="button" class="ct-mis-btn" data-a="mis-pedidos">' + ic('recibo') +
      '<span>Mis pedidos</span><span class="ct-mis-n" aria-label="' + plural(misPedidos.length, 'pedido', 'pedidos') + '">' + misPedidos.length + '</span>' + ic('adelante', 'ct-activo-ic') + '</button></div>';
  }
  onChange(w => { if (w === 'orders' && vistaActual === 'carta') { const c = $('#ct-activo'); if (c) c.innerHTML = avisoPedidoActivo(); } });

  /* ---- Barra de pedido ---- */
  function pintarBarra() {
    const b = $('#barra'); if (!b) return;
    const n = cartCount();
    b.hidden = n === 0;
    if (n) {
      const m = $('#barra-m'), nuevo = bs(cartTotal()), cambio = m.textContent && m.textContent !== nuevo;
      $('#barra-n').textContent = plural(n, 'producto', 'productos'); m.textContent = nuevo;
      if (cambio) animarUnaVez(m, 'pulso');
    }
  }
  /* Repinta los controles de las filas afectadas y devuelve el foco al mismo botón */
  /* Reinicia una animación de una sola vez sobre un elemento (sirve para repetirla al tocar de nuevo) */
  function animarUnaVez(el, clase) { if (!el || reducido()) return; el.classList.remove(clase); void el.offsetWidth; el.classList.add(clase); }
  function refrescarCarta(foco) {
    const filaAntes = foco && ($('.' + (foco.zona || 'prod') + '[data-id="' + foco.id + '"]', app));
    const habiaContador = foco && foco.habia !== undefined ? foco.habia : !!(filaAntes && $('.contador', filaAntes));
    $$('.prod[data-id]', app).forEach(a => { const it = ITEM[a.dataset.id]; $('.p-der', a).innerHTML = filaDerecha(it); });
    const pr = $('.promo[data-id]', app); if (pr) $('.promo-pie', pr).innerHTML = pieDePromo(ITEM[pr.dataset.id]);
    $$('.tarjeta[data-id]', app).forEach(t => { $('.tarjeta-acc', t).innerHTML = controlTarjeta(ITEM[t.dataset.id]); });
    pintarBarra();
    if (foco) {
      const fila = $('.' + (foco.zona || 'prod') + '[data-id="' + foco.id + '"]', app) || $('.prod[data-id="' + foco.id + '"], .promo[data-id="' + foco.id + '"]', app);
      const b = fila && ($('.p-der [data-a="' + foco.a + '"], .promo-pie [data-a="' + foco.a + '"], .tarjeta-acc [data-a="' + foco.a + '"]', fila) || $('[data-a="' + foco.a + '"]', fila) || $('[data-a="agregar"], [data-a="abrir"]', fila));
      if (b) b.focus();
      const cont = fila && $('.contador', fila);
      if (cont) animarUnaVez(habiaContador ? $('output', cont) : cont, habiaContador ? 'salta' : 'aparece');
    }
  }
  onChange(w => { if (w === 'cart' && vistaActual === 'carta') refrescarCarta(); });

  /* ---- Pestañas con scroll-spy ---- */
  const altoPestanas = () => ($('.ct-tabs', app) || { offsetHeight: 0 }).offsetHeight;
  function marcarActiva() {
    const ids = $$('.ct-tabs .pestana', app).map(b => b.dataset.cat);
    let activa = ids[0];
    const limite = altoPestanas() + 24;
    ids.forEach(id => { const s = document.getElementById(id); if (s && s.getBoundingClientRect().top <= limite) activa = id; });
    if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) activa = ids[ids.length - 1];
    $$('.ct-tabs .pestana', app).forEach(b => {
      const on = b.dataset.cat === activa;
      if (on) { if (b.getAttribute('aria-current') !== 'true') { b.setAttribute('aria-current', 'true'); centrar(b); } } else b.removeAttribute('aria-current');
    });
  }
  function centrar(b) {
    const nav = b.parentElement;
    nav.scrollTo({ left: b.offsetLeft - (nav.clientWidth - b.offsetWidth) / 2, behavior: desplazamiento() });
  }

  /* ---- Búsqueda ---- */
  function abrirBusqueda(enfocar) {
    $('#ct-buscar').hidden = false; $('[data-a="buscar"]', app).setAttribute('aria-expanded', 'true');
    estadoCarta.buscando = true;
    if (enfocar) $('#q').focus();
  }
  function cerrarBusqueda(devolverFoco) {
    $('#ct-buscar').hidden = true; const b = $('[data-a="buscar"]', app); b.setAttribute('aria-expanded', 'false');
    estadoCarta.buscando = false; estadoCarta.q = ''; $('#q').value = ''; filtrar('');
    if (devolverFoco) b.focus();
  }
  function filtrar(texto) {
    const q = norm(texto).trim(), filas = $$('.prod', app);
    let n = 0;
    filas.forEach(a => { const ok = !q || a.dataset.txt.indexOf(q) > -1; a.hidden = !ok; if (ok) n++; });
    $$('.seccion', app).forEach(s => { s.hidden = !$('.prod:not([hidden])', s); });
    const promo = $('.promo', app); if (promo) promo.hidden = !!q;
    $$('.destacada', app).forEach(d => { d.hidden = !!q; });
    $('.ct-tabs', app).hidden = !!q;
    const res = $('#q-res'), vacio = $('#q-vacio');
    res.textContent = q ? (n === 1 ? '1 resultado' : n + ' resultados') : '';
    vacio.hidden = !(q && n === 0);
    if (q && n === 0) vacio.textContent = 'No encontramos "' + texto.trim() + '". Prueba con otra palabra o revisa las categorías.';
  }

  /* ---- Eventos de la carta ---- */
  function alHacerClic(e) {
    const b = e.target.closest('[data-a]');
    // Tocar el nombre o la descripción de un producto disponible abre su hoja (el botón accesible sigue siendo el nombre)
    if (!b) { const t = e.target.closest('.prod:not(.prod-agotado) .p-txt'); if (t) { const n = t.querySelector('.p-abrir'); GANCHOS.abrirProducto(ITEM[n.dataset.id], n); } return; }
    const a = b.dataset.a, id = b.dataset.id, it = id && ITEM[id];
    if (a === 'cambiar-mesa') return ir('mesa');
    if (a === 'mesonero') return llamarMesonero();
    if (a === 'ver-pedido') return ir('pedido');
    if (a === 'buscar') { if ($('#ct-buscar').hidden) abrirBusqueda(true); else cerrarBusqueda(false); return; }
    if (a === 'ver-seguimiento') { verPedido(+b.dataset.pedido); return ir('seguimiento'); }
    if (a === 'mis-pedidos') return ir('pedidos');
    if (a === 'ir-cat') {
      const s = document.getElementById(b.dataset.cat); if (!s) return;
      const y = s.getBoundingClientRect().top + scrollY - altoPestanas() - 8;
      scrollTo({ top: y, behavior: desplazamiento() });
      return;
    }
    if (!it) return;
    if (a === 'abrir') { if (GANCHOS.abrirProducto) GANCHOS.abrirProducto(it, b); return; }
    if (a === 'agregar') {
      const contenedor = b.closest('.prod, .promo, .tarjeta'), habia = !!(contenedor && $('.contador', contenedor));   // antes de que el carrito repinte
      GANCHOS.agregar({ id: it.id, qty: 1 }, it, () => {
        refrescarCarta({ id: it.id, a: 'mas', zona: zonaDe(b), habia: habia });
        anunciar('Agregaste ' + nombreDe(it) + '. ' + plural(cartCount(), 'producto', 'productos') + ', ' + bs(cartTotal()) + '.');
      }, b);
      return;
    }
    if (a === 'mas') {
      if (b.getAttribute('aria-disabled') === 'true') { aviso('Puedes pedir hasta ' + MAX_CANT + ' de cada producto.'); return; }
      sumar({ id: it.id, qty: 1 }); return refrescarCarta({ id: it.id, a: 'mas', zona: zonaDe(b) });
    }
    if (a === 'menos') { cambiarCantidad(lineasDe(it.id)[0].key, -1); return refrescarCarta({ id: it.id, a: 'menos', zona: zonaDe(b) }); }
  }
