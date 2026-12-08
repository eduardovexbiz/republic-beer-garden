
  /* =====================================================================
     8. MIS PEDIDOS: historial de esta visita (en curso, pagados y cancelados)
     Sin almacenamiento del navegador: es el historial de la sesión, y la pantalla lo dice.
     ===================================================================== */
  const FILTROS = [['todos', 'Todos'], ['curso', 'En curso'], ['pagados', 'Pagados'], ['cancelados', 'Cancelados']];
  let filtroPedidos = 'todos';
  const pagado = p => !p.cancelado && (medioDe(p.medio).pagado || !!p.order.deliveredAt);
  const enCurso = p => !p.cancelado && !p.order.deliveredAt;
  const CUMPLE = { todos: () => true, curso: enCurso, pagados: pagado, cancelados: p => !!p.cancelado };

  function estadoPedido(p) {
    if (p.cancelado) return ['agotado', 'Cancelado'];
    const et = orderStage(p.order);
    return [['recibido', 'Recibido'], ['preparando', 'Preparando'], ['listo', 'En camino'], ['listo', 'Entregado']][et];
  }
  function cobroPedido(p) {
    const m = medioDe(p.medio);
    if (p.cancelado) return m.pagado ? 'Cancelado · te devolvemos ' + bs(p.totales.total) : 'Cancelado · sin cobro';
    if (m.pagado) return 'Pagado con ' + m.nombre;
    if (p.order.deliveredAt) return m.nombre + ' · cobrado al entregar';
    return m.nombre + ' · pagas al recibir';
  }
  function resumenLineas(p) {
    const t = p.lineas.map(l => l.qty + ' ' + (ITEM[l.id].cat === 'pizzas' ? 'Pizza ' : '') + l.nombre + (l.variant ? ' (' + l.variant.toLowerCase() + ')' : ''));
    return t.length > 3 ? t.slice(0, 3).join(', ') + ' y ' + (t.length - 3) + ' más' : t.join(', ');
  }
  function itemPedido(p) {
    const e = estadoPedido(p), id = p.order.id;
    return '<li><article class="mp-item' + (p.cancelado ? ' mp-cancelado' : '') + '" aria-labelledby="mp-' + id + '">' +
      '<div class="mp-cab"><h2 id="mp-' + id + '" class="mp-n"><span class="sr-only">Pedido </span><span class="display">' + id + '</span></h2>' +
      '<span class="estado estado-' + e[0] + '">' + e[1] + '</span></div>' +
      '<p class="mp-meta">' + horaCaracas(p.cuando) + ' · ' + esc(cobroPedido(p)) + '</p>' +
      '<p class="mp-lineas">' + esc(resumenLineas(p)) + '</p>' +
      '<div class="mp-pie"><p class="mp-total"><span class="display">' + bs(p.totales.total) + '</span><span class="p-ref">Ref. ' + refUsd(p.totales.total) + '</span></p>' +
      '<div class="mp-acc"><button type="button" class="btn btn-chip" data-a="mp-seguir" data-pedido="' + id + '">' + (enCurso(p) ? 'Ver cómo va' : 'Detalle') + '</button>' +
      '<button type="button" class="btn btn-chip" data-a="mp-comprobante" data-pedido="' + id + '" aria-label="Comprobante del pedido ' + id + '">' + ic('recibo') + 'Comprobante</button></div></div>' +
      '</article></li>';
  }

  VISTAS.pedidos = {
    pintar() {
      const lista = misPedidos.filter(CUMPLE[filtroPedidos]).slice().reverse();
      const cuentaDe = k => misPedidos.filter(CUMPLE[k]).length;
      const totalVisita = r2(misPedidos.filter(p => !p.cancelado).reduce((s, p) => s + p.totales.total, 0));
      const vacio = !misPedidos.length
        ? '<div class="mp-vacio"><p>Todavía no has pedido nada en esta visita.</p><p>Cuando pidas, aquí ves cada pedido, cómo va y su comprobante.</p></div>'
        : !lista.length ? '<div class="mp-vacio"><p>No hay pedidos ' + { curso: 'en curso', pagados: 'pagados', cancelados: 'cancelados' }[filtroPedidos] + '.</p></div>' : '';
      return '<div class="vista pedidos"><button type="button" class="volver" data-a="volver">' + ic('atras') + 'Volver a la carta</button>' +
        '<h1 class="ped-h1" data-foco><span class="display ped-t">Mis pedidos</span><span class="display ped-mesa">Mesa ' + store.table + '</span></h1>' +
        '<p class="mp-nota">Los pedidos de esta visita. Al cerrar la página se borran de este teléfono.</p>' +
        (misPedidos.length ? '<div class="mp-filtros" role="group" aria-label="Mostrar pedidos">' +
          FILTROS.map(([k, t]) => '<button type="button" class="mp-filtro" data-a="mp-filtro" data-v="' + k + '" aria-pressed="' + (filtroPedidos === k) + '">' + t + ' <span>' + cuentaDe(k) + '</span></button>').join('') + '</div>' : '') +
        (vacio || '<ul class="mp-lista" aria-live="polite">' + lista.map(itemPedido).join('') + '</ul>') +
        (misPedidos.length ? '<p class="mp-suma">Total de la visita: <b>' + bs(totalVisita) + '</b>, sin contar cancelados.</p>' : '') +
        '<div class="pie-fijo"><button type="button" class="btn btn-principal" data-a="volver">Ver la carta</button></div></div>';
    },
    montar() {
      app.onclick = e => {
        const b = e.target.closest('[data-a]'); if (!b) return;
        const a = b.dataset.a;
        if (a === 'volver') return volverA('carta');
        if (a === 'mp-filtro') {
          filtroPedidos = b.dataset.v;
          app.innerHTML = VISTAS.pedidos.pintar(); posicionarFlotantes();
          const f = $('[data-a="mp-filtro"][data-v="' + filtroPedidos + '"]', app); if (f) f.focus();
          anunciar($$('.mp-item', app).length + ' pedidos.');
          return;
        }
        if (a === 'mp-seguir') { verPedido(+b.dataset.pedido); return ir('seguimiento'); }
        if (a === 'mp-comprobante') { verPedido(+b.dataset.pedido); return ir('comprobante'); }
      };
    }
  };
  TITULOS.pedidos = 'Mis pedidos';
  onChange(w => { if (w === 'orders' && vistaActual === 'pedidos') { const y = scrollY; app.innerHTML = VISTAS.pedidos.pintar(); scrollTo(0, y); posicionarFlotantes(); } });
