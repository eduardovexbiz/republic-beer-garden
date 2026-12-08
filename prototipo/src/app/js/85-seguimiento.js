
  /* =====================================================================
     6. SEGUIMIENTO y 7. COMPROBANTE
     Las etapas salen del estado real de las estaciones (lógica compartida).
     ===================================================================== */
  const TITULO_ETAPA = ['Recibido', 'Lo están preparando', 'Va camino a tu mesa', 'Buen provecho'];
  const ORDEN_EST = ['Barra', 'Cocina', 'Parrilla', 'Pizzas'];
  const ESTADO_EST = { nuevo: 'en espera', prep: 'en preparación', listo: 'listo' };
  const PRIMER_PASO_MS = 20000;   // ventana para cancelar antes de que la cocina o la barra empiecen (demo)
  const PASO_MS = 7000;           // ritmo de la demo entre pasos
  const demoVisible = () => new URLSearchParams(location.search).get('demo') === '1' || reducido();

  let pedidoVistoId = null;
  const pedidoPorId = id => misPedidos.find(p => p.order.id === id);
  const pedidoVisto = () => pedidoPorId(pedidoVistoId) || misPedidos[misPedidos.length - 1];
  function verPedido(id) { if (pedidoPorId(id)) pedidoVistoId = id; }
  function pedidosActivos() { return misPedidos.filter(p => !p.cancelado && !p.order.deliveredAt); }
  const empezado = o => Object.keys(o.st).some(k => o.st[k].status !== 'nuevo');
  const sePuedeCancelar = p => !p.cancelado && !empezado(p.order);

  function subtituloSeguimiento(p, etapa) {
    const m = medioDe(p.medio), monto = bs(p.totales.total);
    if (p.cancelado) return m.pagado ? 'No se preparó. Te devolvemos ' + monto + ' por ' + m.nombre + '. Demo: el reembolso es simulado.' : 'No se preparó y no pagas nada.';
    const cobro = m.pagado ? 'Pagado con ' + m.nombre + '. '
      : p.medio === 'debito' ? 'Pagas ' + monto + ' con tarjeta de débito: te llevamos el punto de venta. '
      : 'Pagas en dólares al recibir tu pedido. ';
    if (etapa === 3) return cobro + 'Que lo disfrutes.';
    if (etapa === 2) return cobro + 'Tu mesonero ya lo lleva a la mesa.';
    return cobro + 'Te avisamos aquí cuando salga hacia tu mesa.';
  }
  function horaEtapa(o, i) {
    if (i === 0) return o.createdAt;
    if (i === 1) { const s = Object.keys(o.st).map(k => o.st[k].startedAt).filter(Boolean); return s.length ? Math.min.apply(null, s) : null; }
    if (i === 2) return o.readyAt;
    return o.deliveredAt;
  }
  function lineaEstaciones(o) {
    return Object.keys(o.st).sort((a, b) => ORDEN_EST.indexOf(a) - ORDEN_EST.indexOf(b)).map(k => k + ': ' + ESTADO_EST[o.st[k].status] + '.').join(' ');
  }
  function pasosHtml(o, etapa) {
    const nombres = ['Recibido', 'Preparando', 'En camino a tu mesa', 'Entregado'];
    return '<ol class="pasos" aria-label="Estado del pedido">' + nombres.map((n, i) => {
      const hecho = i === 0 || i < etapa || etapa === 3, actual = etapa >= 1 && i === etapa && etapa < 3;
      const hora = horaEtapa(o, i);
      const marca = hecho ? '<span class="paso-m paso-hecho">' + ic('check') + '</span>' : '<span class="paso-m ' + (actual ? 'paso-actual' : 'paso-pend') + '"></span>';
      const conector = i < 3 ? '<span class="paso-linea' + (hecho && i < etapa ? ' paso-linea-ok' : '') + '" aria-hidden="true"></span>' : '';
      const estado = hecho ? '' : actual ? '<span class="sr-only">, en curso</span>' : '<span class="sr-only">, pendiente</span>';
      const texto = '<b>' + n + '</b>' + estado + (hecho && hora ? ' <span class="paso-hora">a las ' + horaCaracas(hora) + '</span>' : '') +
        (i === 1 && etapa === 1 ? '<span class="paso-est">' + esc(lineaEstaciones(o)) + '</span>' : '');
      return '<li' + (actual ? ' aria-current="step"' : '') + (hecho ? ' class="hecho"' : actual ? ' class="actual"' : '') + '><span class="paso-col">' + marca + conector + '</span><p class="paso-t">' + texto + '</p></li>';
    }).join('') + '</ol>';
  }

  /* "Pedir otra ronda": las bebidas (estación Barra) del pedido que se está viendo */
  function bebidasDe(p) { return p.lineas.filter(l => stationOf(ITEM[l.id]) === 'Barra'); }
  function textoRonda(b) {
    const total = r2(b.reduce((s, l) => s + l.unit * l.qty, 0));
    let t;
    if (b.length === 1 && b[0].qty === 1) {
      const l = b[0], v = (l.variant || '').toLowerCase();
      t = v.indexOf('tobo') === 0 ? 'Otro tobo de ' + l.nombre : v === 'unidad' ? 'Otra unidad de ' + l.nombre : 'Repetir ' + l.nombre;
    } else t = 'Repetir ' + plural(b.reduce((n, l) => n + l.qty, 0), 'bebida', 'bebidas') + ' del pedido';
    return t + ', ' + bs(total);
  }
  function pedirOtraRonda(p) {
    const b = bebidasDe(p), faltan = [];
    b.forEach(l => {
      if (!disponible(ITEM[l.id])) { faltan.push(l.nombre); return; }
      sumar({ id: l.id, qty: l.qty, variant: l.variant, choice: l.choice, addons: l.addons, notes: l.notes });
    });
    ir('pedido');
    if (faltan.length) aviso((faltan.length === 1 ? faltan[0] + ' se agotó y no la agregamos.' : faltan.join(', ') + ' se agotaron y no las agregamos.'));
    else anunciar('Agregamos la ronda a tu pedido.');
  }

  function listaPedidos(actual) {
    if (misPedidos.length < 2) return '';
    return '<nav class="sg-lista" aria-label="Pedidos de esta mesa">' + misPedidos.map(p => {
      const e = p.cancelado ? 'Cancelado' : TITULO_ETAPA[orderStage(p.order)];
      return '<button type="button" class="sg-chip" data-a="ver-otro" data-pedido="' + p.order.id + '"' + (p === actual ? ' aria-current="true"' : '') + '>' +
        '<span class="sg-chip-n">' + p.order.id + '</span><span class="sg-chip-e">' + e + '</span></button>';
    }).join('') + '</nav>';
  }

  VISTAS.seguimiento = {
    pintar() {
      const p = pedidoVisto(); if (!p) { setTimeout(() => ir('carta', { reemplazar: true }), 0); return ''; }
      const o = p.order, b = bebidasDe(p);
      return '<div class="vista seguimiento"><button type="button" class="volver" data-a="volver">' + ic('atras') + 'Volver a la carta</button>' +
        '<header class="sg-cab"><p class="ct-mesa display"><span>Mesa</span><span class="ct-n">' + o.table + '</span></p>' +
        '<button type="button" class="btn btn-chip" data-a="mesonero">' + ic('campana') + 'Mesonero</button></header>' +
        listaPedidos(p) +
        '<button type="button" class="enlace sg-todos" data-a="mis-pedidos">' + ic('recibo') + 'Ver todos mis pedidos</button>' +
        '<section class="sg-num" aria-labelledby="sg-t"><p class="sg-pre">Pedido</p><p class="display sg-n' + (p.cancelado ? ' sg-n-cancelado' : '') + '">' + o.id + '</p><div id="sg-din"></div></section>' +
        '<div class="pie-fijo pie-seg">' +
        (p.cancelado ? '<button type="button" class="btn btn-principal" data-a="volver">Ver la carta</button>'
          : b.length ? '<button type="button" class="btn-ronda" data-a="ronda"><span><span class="r-t">Pedir otra ronda</span><span class="r-s">' + esc(textoRonda(b)) + '</span></span>' + ic('mas') + '</button>' : '') +
        '<button type="button" class="btn btn-secundario" data-a="comprobante">Ver comprobante</button>' +
        '<button type="button" class="demo-avanzar' + (demoVisible() ? ' visible' : '') + '" data-a="demo-avanzar"' + (p.cancelado || o.deliveredAt ? ' hidden' : '') + '>Demo: avanzar el pedido</button></div></div>';
    },
    montar() {
      pintarDinamico(false);
      app.onclick = e => {
        const b = e.target.closest('[data-a]'); if (!b) return;
        const a = b.dataset.a, p = pedidoVisto();
        if (a === 'volver') return volverA('carta');
        if (a === 'mesonero') return llamarMesonero();
        if (a === 'comprobante') return ir('comprobante');
        if (a === 'mis-pedidos') return ir('pedidos');
        if (a === 'ver-otro') { verPedido(+b.dataset.pedido); return mostrar(); }
        if (a === 'demo-avanzar') return avanzarPedido(p);
        if (a === 'ronda') return pedirOtraRonda(p);
        if (a === 'cancelar-pedido') return pedirCancelacion(p, b);
      };
    }
  };
  let etapaVista = { id: null, et: -1 };
  function pintarDinamico(anuncia) {
    const p = pedidoVisto(), box = $('#sg-din'); if (!p || !box) return;
    const et = orderStage(p.order);
    const titulo = p.cancelado ? 'Pedido cancelado' : TITULO_ETAPA[et];
    box.innerHTML = '<h1 id="sg-t" class="sg-titulo" data-foco>' + titulo + '</h1><p class="sg-sub">' + esc(subtituloSeguimiento(p, et)) + '</p>' +
      (sePuedeCancelar(p) ? '<p class="sg-cancelar">¿Te equivocaste? <button type="button" class="enlace" data-a="cancelar-pedido">Cancelar pedido</button></p>' : '') +
      (p.cancelado ? '' : pasosHtml(p.order, et));
    if (etapaVista.id === p.order.id && etapaVista.et !== et) animarUnaVez(box, 'cambio-etapa');
    if (anuncia && (etapaVista.id !== p.order.id || etapaVista.et !== et)) anunciar(titulo + '. ' + (et === 1 && !p.cancelado ? lineaEstaciones(p.order) : ''));
    etapaVista = { id: p.order.id, et: et };
    const demo = $('[data-a="demo-avanzar"]', app); if (demo) demo.hidden = !!(p.cancelado || p.order.deliveredAt);
    const lista = $('.sg-lista', app); if (lista) lista.outerHTML = listaPedidos(p);
  }
  onChange(w => { if (w === 'orders' && vistaActual === 'seguimiento') pintarDinamico(true); });

  /* Cancelar: solo mientras la cocina y la barra no empiezan. Se confirma; la acción segura es la principal. */
  function pedirCancelacion(p, desde) {
    const m = medioDe(p.medio);
    confirmar({
      titulo: '¿Cancelar el pedido ' + p.order.id + '?',
      texto: 'Todavía no lo empiezan a preparar. ' + (m.pagado ? 'Si lo cancelas, te devolvemos ' + bs(p.totales.total) + ' por ' + m.nombre + '.' : 'Si lo cancelas, no se prepara y no pagas nada.'),
      seguro: 'Mantener el pedido', peligro: 'Sí, cancelar el pedido', desde: desde,
      alConfirmar: () => {
        if (!sePuedeCancelar(p)) {   // pudo empezar mientras la persona decidía
          aviso('Ya lo están preparando. Para cambiar algo, avísale a tu mesonero.');
          pintarDinamico(false); return;
        }
        p.cancelado = Date.now();
        const i = store.orders.indexOf(p.order); if (i > -1) store.orders.splice(i, 1);   // sale de cocina y barra
        emit('orders');
        mostrar();   // la pantalla entera cambia: sin otra ronda, número tachado, Ver la carta
        aviso('Cancelamos el pedido ' + p.order.id + '.');
      }
    });
  }

  /* Avance de la demo: una acción por paso (empezar, terminar, entregar) */
  function avanzarPedido(p) {
    const o = p.order;
    if (p.cancelado || o.deliveredAt) return;
    p.proximo = Date.now() + PASO_MS;
    const ests = Object.keys(o.st).sort((a, b) => ORDEN_EST.indexOf(a) - ORDEN_EST.indexOf(b));
    const nuevo = ests.find(k => o.st[k].status === 'nuevo');
    if (nuevo) return advance(o.id, nuevo);
    const prep = ests.find(k => o.st[k].status === 'prep');
    if (prep) return advance(o.id, prep);
    deliver(o.id);
  }
  // El temporizador avanza todos los pedidos de la mesa aunque la persona esté en otra pantalla.
  // Se apaga con prefers-reduced-motion; el botón de demo siempre sirve.
  let avanceAutomatico = true;   // el modo estudio lo apaga para que el moderador controle el ritmo
  setInterval(() => {
    if (!avanceAutomatico || reducido() || hojaAbierta) return;     // no cambia nada debajo de una hoja abierta
    const ahora = Date.now();
    misPedidos.forEach(p => { if (!p.cancelado && !p.order.deliveredAt && ahora >= p.proximo) avanzarPedido(p); });
  }, 1000);

  /* ---- Comprobante (del pedido que se está viendo) ---- */
  VISTAS.comprobante = {
    pintar() {
      const p = pedidoVisto(); if (!p) { setTimeout(() => ir('carta', { reemplazar: true }), 0); return ''; }
      const t = p.totales, o = p.order, m = medioDe(p.medio), s = CONFIG.legal.servicio;
      const filas = p.lineas.map(l => {
        const it = ITEM[l.id], det = [];
        if (l.variant) det.push(l.variant.toLowerCase());
        if (l.choice) det.push(l.choice.toLowerCase());
        (l.addons || []).forEach(a => det.push('con ' + (it.addons.find(x => x.id === a) || { label: a }).label.replace('Agrega tu ', '')));
        return '<tr><th scope="row">' + l.qty + ' ' + esc(l.nombre) + (det.length ? ', ' + esc(det.join(', ')) : '') + '</th><td>Bs ' + num(l.unit * l.qty * p.tasa) + '</td></tr>';
      }).join('');
      return '<div class="vista comprobante"><button type="button" class="volver no-imprimir" data-a="volver">' + ic('atras') + 'Volver al seguimiento</button>' +
        '<article class="papel" aria-labelledby="rec-t"><header><h1 id="rec-t" class="display rec-t" data-foco>Republic Beer Garden</h1>' +
        '<p class="rec-sub">' + esc(CONFIG.ciudad) + '. RIF ' + esc(CONFIG.legal.rif) + '</p></header>' +
        (p.cancelado ? '<p class="rec-cancelado">Pedido cancelado a las ' + horaCaracas(p.cancelado) + '.' + (m.pagado ? ' Reembolso de ' + bs(t.total) + ' por ' + m.nombre + '.' : ' Sin cobro.') + '</p>' : '') +
        '<dl class="rec-datos"><dt>Pedido</dt><dd><b>' + o.id + '</b></dd><dt>Mesa</dt><dd><b>' + o.table + '</b></dd>' +
        '<dt>Fecha</dt><dd>' + fechaCaracas(p.cuando) + ', ' + horaCaracas(p.cuando) + '</dd><dt>Pago</dt><dd>' + m.enComprobante + '</dd>' +
        (p.rif ? '<dt>Factura a</dt><dd>' + esc(p.razon) + '</dd><dt>RIF del cliente</dt><dd>' + esc(p.rif) + '</dd>' : '') + '</dl><hr class="rec-raya">' +
        '<table class="rec-tabla"><caption class="sr-only">Productos del pedido</caption><tbody>' + filas +
        '<tr class="rec-sep rec-aux"><th scope="row">Subtotal</th><td>Bs ' + num(t.subtotal * p.tasa) + '</td></tr>' +
        (s > 0 ? '<tr class="rec-aux"><th scope="row">Servicio (' + Math.round(s * 100) + ' %)</th><td>Bs ' + num(t.servicio * p.tasa) + '</td></tr>' : '') +
        (t.igtf > 0 ? '<tr class="rec-aux"><th scope="row">IGTF (3 %)</th><td>Bs ' + num(t.igtf * p.tasa) + '</td></tr>' : '') +
        '<tr class="rec-total"><th scope="row" class="display">Total</th><td class="display">Bs ' + num(t.total * p.tasa) + '</td></tr></tbody></table>' +
        '<p class="rec-ref">Ref. ' + refUsd(t.total) + ' a tasa ' + CONFIG.tasa.fuente + ' Bs ' + num(p.tasa) + ' del ' + fechaLocal(p.tasaFecha) + '.' + (CONFIG.legal.ivaIncluido ? ' Precios con IVA incluido.' : '') + '</p>' +
        '<p class="rec-pie">Comprobante del pedido. No es una factura fiscal.</p></article>' +
        '<div class="pie-fijo no-imprimir"><button type="button" class="btn btn-secundario btn-grande" data-a="guardar">' + ic('descargar') + 'Guardar comprobante</button></div></div>';
    },
    montar() {
      app.onclick = e => {
        const b = e.target.closest('[data-a]'); if (!b) return;
        if (b.dataset.a === 'volver') return volverA('seguimiento');
        if (b.dataset.a === 'guardar') window.print();
      };
    }
  };
