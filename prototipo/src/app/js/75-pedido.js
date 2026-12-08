
  /* =====================================================================
     4. TU PEDIDO
     ===================================================================== */
  function textoLinea(l) {
    const it = ITEM[l.id], bits = [];
    if (l.variant) bits.push(l.variant);
    if (l.choice) bits.push(l.choice);
    (l.addons || []).forEach(a => bits.push('Con ' + (it.addons.find(x => x.id === a) || { label: a }).label.replace('Agrega tu ', '')));
    if (l.notes) bits.push('Nota: ' + l.notes);
    return bits.join('. ');
  }
  const nombreAccesible = l => { const it = ITEM[l.id]; return nombreDe(it) + (l.variant ? ' (' + l.variant.toLowerCase() + ')' : ''); };
  function motivoNoDisponible(it) {
    if (store.soldOut.has(it.id)) return 'Se agotó. Quítalo para poder pagar.';
    return 'Esta promo es de otro día. Quítala para poder pagar.';
  }
  const hayNoDisponibles = () => store.cart.some(l => !disponible(ITEM[l.id]));

  function lineaPedido(l) {
    const it = ITEM[l.id], nom = nombreDe(it), det = textoLinea(l), nd = !disponible(it), acc = nombreAccesible(l), tope = l.qty >= MAX_CANT;
    return '<li class="lp' + (nd ? ' lp-nd' : '') + '" data-key="' + esc(l.key) + '"><div class="lp-txt"><p class="lp-nombre">' + esc(nom) + '</p>' +
      (det ? '<p class="lp-det">' + esc(det) + '</p>' : '') +
      (nd ? '<p class="lp-error">' + ic('agotado') + esc(motivoNoDisponible(it)) + '</p>' : '') +
      '<p class="lp-bs">' + bs(unitOf(l) * l.qty) +
      (!nd ? ' <button type="button" class="lp-editar" data-a="editar" data-key="' + esc(l.key) + '" aria-label="Editar ' + esc(acc) + '">Editar</button>' : '') + '</p></div>' +
      '<div class="contador contador-claro" role="group" aria-label="Cantidad de ' + esc(acc) + '">' +
      '<button type="button" data-a="menos" data-key="' + esc(l.key) + '" aria-label="' + esc((l.qty === 1 ? 'Quitar ' : 'Quitar uno, ') + acc) + '">' + ic('menos') + '</button>' +
      '<output aria-live="polite">' + l.qty + '</output>' +
      '<button type="button" data-a="mas" data-key="' + esc(l.key) + '" aria-label="' + esc(tope ? 'Llegaste al máximo de ' + MAX_CANT + ', ' + acc : 'Agregar otro, ' + acc) + '"' + (tope || nd ? ' aria-disabled="true"' : '') + '>' + ic('mas') + '</button></div></li>';
  }

  function desglose(subUsd) {
    const t = totales(subUsd, 'bs'), s = CONFIG.legal.servicio;   // el IGTF, si aplica, se suma en Pagar
    return '<dl class="desglose"><dt>Subtotal</dt><dd>' + bs(t.subtotal) + '</dd>' +
      (s > 0 ? '<dt>Servicio (' + Math.round(s * 100) + ' %)</dt><dd>' + bs(t.servicio) + '</dd>' : '') +
      '<dt class="d-total display">Total</dt><dd class="d-total-v"><span class="display">' + bs(t.total) + '</span><span class="p-ref">Ref. ' + refUsd(t.total) + '</span></dd></dl>';
  }

  VISTAS.pedido = {
    pintar() {
      const cab = '<button type="button" class="volver" data-a="volver">' + ic('atras') + 'Volver a la carta</button>' +
        '<h1 class="ped-h1" data-foco><span class="display ped-t">Tu pedido</span><span class="display ped-mesa">Mesa ' + store.table + '</span></h1>';
      if (!store.cart.length) {
        const act = pedidosActivos(), ult = act[act.length - 1];
        return '<div class="vista pedido">' + cab + '<p class="ped-vacio">Tu pedido está vacío. Agrega algo de la carta.</p>' +
          (ult ? '<button type="button" class="enlace enlace-accion ped-seg" data-a="ver-seguimiento" data-pedido="' + ult.order.id + '">Ver cómo va el pedido ' + ult.order.id + ic('adelante') + '</button>' : '') +
          '<div class="pie-fijo"><button type="button" class="btn btn-principal" data-a="volver">Ver la carta</button></div></div>';
      }
      const bloqueado = hayNoDisponibles();
      return '<div class="vista pedido">' + cab + '<ul class="lineas">' + store.cart.map(lineaPedido).join('') + '</ul>' +
        '<button type="button" class="enlace enlace-accion" data-a="volver">' + ic('mas') + 'Agregar algo más</button>' +
        desglose(cartTotal()) +
        '<p class="ped-nota">' + (CONFIG.legal.ivaIncluido ? 'Precios con IVA incluido. ' : '') + '' + etiquetaTasa() + ': Bs ' + num(CONFIG.tasa.bs) + '.</p>' +
        '<div class="pie-fijo">' + (bloqueado ? '<p id="ped-motivo" class="ped-motivo">Quita los productos agotados para poder pagar.</p>' : '') +
        '<button type="button" class="btn btn-principal" data-a="pagar"' + (bloqueado ? ' aria-disabled="true" aria-describedby="ped-motivo"' : '') + '>Ir a pagar</button></div></div>';
    },
    montar() { app.onclick = alHacerClicPedido; }
  };

  /* Repinta en su lugar, sin perder la posición; el foco vuelve al control equivalente */
  function repintarPedido(foco) {
    if (vistaActual !== 'pedido') return;
    const y = scrollY, activo = document.activeElement;
    const recuerdo = !foco && activo && app.contains(activo) && activo.dataset ? { key: activo.dataset.key, a: activo.dataset.a } : null;
    app.innerHTML = VISTAS.pedido.pintar();
    scrollTo(0, y);
    posicionarFlotantes();
    const f = foco || recuerdo; if (!f) return;
    const b = f.key ? $('.lp[data-key="' + CSS.escape(f.key) + '"] [data-a="' + f.a + '"]', app) : null;
    (b || $('.lp [data-a="menos"]', app) || $('[data-a="volver"]', app)).focus();
    if (b && (f.a === 'mas' || f.a === 'menos')) animarUnaVez($('output', b.parentElement), 'salta');
  }
  onChange(w => { if ((w === 'cart' || w === 'orders') && vistaActual === 'pedido') repintarPedido(); });

  function alHacerClicPedido(e) {
    const b = e.target.closest('[data-a]'); if (!b) return;
    const a = b.dataset.a, key = b.dataset.key;
    if (a === 'volver') return volverA('carta');
    if (a === 'ver-seguimiento') { verPedido(+b.dataset.pedido); return ir('seguimiento'); }
    if (a === 'pagar') {
      if (b.getAttribute('aria-disabled') === 'true') { anunciar('Quita los productos agotados para poder pagar.'); return; }
      return ir('pago');
    }
    if (a === 'editar') {
      const l = store.cart.find(x => x.key === key); if (!l) return;
      return abrirProducto(ITEM[l.id], b, { linea: Object.assign({}, l) });
    }
    if (a === 'mas' || a === 'menos') {
      if (a === 'mas' && b.getAttribute('aria-disabled') === 'true') {
        anunciar(store.cart.find(l => l.key === key).qty >= MAX_CANT ? 'Puedes pedir hasta ' + MAX_CANT + ' de cada producto.' : 'Este producto ya no está disponible.');
        return;
      }
      const i = store.cart.findIndex(l => l.key === key);
      cambiarCantidad(key, a === 'mas' ? 1 : -1);
      const sigue = store.cart[i] && store.cart[i].key === key;
      const vecino = sigue ? key : ((store.cart[i] || store.cart[i - 1] || {}).key);
      repintarPedido({ key: vecino, a: sigue ? a : 'menos' });
    }
  }
