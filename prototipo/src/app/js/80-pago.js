
  /* =====================================================================
     5. PAGAR (simulado)
     ===================================================================== */
  const MEDIOS = [
    { id: 'movil', nombre: 'Pago móvil', ayuda: 'Te damos los datos del local al tocar Pagar.', pagado: true, enComprobante: 'Pago móvil' },
    { id: 'debito', nombre: 'Tarjeta de débito', ayuda: 'Te llevamos el punto de venta a la mesa.', pagado: false, enComprobante: 'Tarjeta de débito, en la mesa' },
    { id: 'divisas', nombre: 'Dólares en efectivo', ayuda: 'Puede sumar IGTF de 3 %. Lo verás antes de pagar.', pagado: false, enComprobante: 'Dólares en efectivo, al recibir' }
  ];
  const medioDe = id => MEDIOS.find(m => m.id === id);
  const PROCESO_MS = 1600;
  /* El estado del pago se conserva al volver al pedido y regresar: medio, datos de la factura y si estaba abierta. */
  const pago = { medio: 'movil', rifAbierto: false, rif: '', razon: '', procesando: false, t: 0, fallosPendientes: new URLSearchParams(location.search).get('fallo') === '1' ? 1 : 0 };

  /* RIF (J, G, C: 8 dígitos y verificador) o cédula (V, E: 6 a 9 dígitos). Se normaliza al salir del campo. */
  function normalizarRif(v) {
    const s = String(v).toUpperCase().replace(/[\s.]/g, '').replace(/-/g, '');
    const m = s.match(/^([VEJGPC])(\d{6,10})$/); if (!m) return null;
    const [, letra, dig] = m;
    if ('JGC'.indexOf(letra) > -1) return dig.length === 9 ? letra + '-' + dig.slice(0, 8) + '-' + dig.slice(8) : null;
    if (letra === 'P') return dig.length >= 6 ? letra + '-' + dig : null;
    if (dig.length === 10) return null;
    return letra + '-' + dig;
  }

  /* Horas y fechas siempre en la hora de Caracas */
  function partesCaracas(ms) {
    const p = {};
    new Intl.DateTimeFormat('es-VE', { timeZone: 'America/Caracas', day: '2-digit', month: '2-digit', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true })
      .formatToParts(new Date(ms)).forEach(x => { p[x.type] = x.value; });
    return p;
  }
  /* Nombre o razón social: sin espacios de más; al menos 2 letras o números */
  function normalizarRazon(v) {
    const s = String(v).replace(/\s+/g, ' ').trim();
    return (s.match(/[\p{L}\p{N}]/gu) || []).length >= 2 ? s : null;
  }
  const horaCaracas = ms => { const p = partesCaracas(ms); return (+p.hour) + ':' + p.minute + ' ' + (/p/i.test(p.dayPeriod) ? 'pm' : 'am'); };
  const fechaCaracas = ms => { const p = partesCaracas(ms); return p.day + '/' + p.month + '/' + p.year; };

  const bloqueIgtf = t => t.igtf > 0
    ? '<dl class="desglose desglose-igtf"><dt>Total del pedido</dt><dd>' + bs(t.total - t.igtf) + '</dd><dt>IGTF (3 %)</dt><dd>' + bs(t.igtf) + '</dd></dl>' : '';

  function pintarPago() {
    const t = totales(cartTotal(), pago.medio);
    return '<div class="vista pago"><button type="button" class="volver" data-a="volver">' + ic('atras') + 'Volver a tu pedido</button>' +
      '<h1 class="display pg-t" data-foco>Pagar</h1>' +
      '<p class="pg-total"><span class="pg-et">Total de la mesa ' + store.table + '</span><span class="pg-monto"><span class="display" id="pg-bs">' + bs(t.total) + '</span><span class="p-ref" id="pg-ref">Ref. ' + refUsd(t.total) + '</span></span></p>' +
      '<div id="pg-igtf">' + bloqueIgtf(t) + '</div>' +
      '<fieldset class="medios"><legend>¿Cómo vas a pagar?</legend>' +
      MEDIOS.map(m => '<label class="medio"><input type="radio" name="medio" value="' + m.id + '"' + (m.id === pago.medio ? ' checked' : '') + '>' +
        '<span class="medio-c"><span class="radio-o" aria-hidden="true"></span><span class="medio-t"><span class="medio-n">' + m.nombre + '</span><span class="medio-a">' + m.ayuda + '</span></span></span></label>').join('') +
      '</fieldset>' +
      '<details class="rif"' + (pago.rifAbierto ? ' open' : '') + '><summary><span>¿Necesitas factura? <span class="op">(opcional)</span></span>' + ic('abajo') + '</summary>' +
      '<div class="rif-cuerpo"><label class="campo-etq" for="razon">Nombre o razón social</label>' +
      '<input id="razon" class="campo" name="razon" autocomplete="organization" autocapitalize="words" enterkeyhint="next" maxlength="120" placeholder="Ej.: Inversiones Caroní, C.A." value="' + esc(pago.razon) + '" aria-describedby="rif-ayuda razon-err">' +
      '<p id="razon-err" class="campo-error" role="alert"></p>' +
      '<label class="campo-etq campo-sig" for="rif">RIF o cédula</label>' +
      '<input id="rif" class="campo" name="rif" autocomplete="off" autocapitalize="characters" spellcheck="false" enterkeyhint="done" placeholder="Ej.: J-12345678-9 o V-12345678" value="' + esc(pago.rif) + '" aria-describedby="rif-ayuda rif-err">' +
      '<p id="rif-ayuda" class="campo-ayuda">Los usamos solo para tu factura. Si los dejas vacíos, pagas sin factura.</p><p id="rif-err" class="campo-error" role="alert"></p></div></details>' +
      '<div class="pie-fijo"><p id="pg-error" class="pg-error" role="alert" hidden></p>' +
      '<p class="pg-demo">Demo: el pago es simulado. No pedimos tus datos para pedir; solo nombre y RIF si quieres factura.</p>' +
      '<button type="button" class="btn btn-principal" id="pg-pagar" data-a="pagar">Pagar ' + bs(t.total) + '</button>' +
      '<button type="button" class="enlace pg-cancelar" id="pg-cancelar" data-a="cancelar-pago" hidden>Cancelar pago</button></div></div>';
  }
  VISTAS.pago = {
    pintar() {
      // Sin productos, o con algo agotado, no se puede pagar: de vuelta a Tu pedido
      if (!store.cart.length || hayNoDisponibles()) { setTimeout(() => ir('pedido', { reemplazar: true }), 0); }
      return pintarPago();
    },
    montar() {
      pago.procesando = false;
      app.onclick = e => {
        const b = e.target.closest('[data-a]'); if (!b) return;
        if (b.dataset.a === 'cancelar-pago') return cancelarPago('Cancelaste el pago. No se cobró nada.');
        if (pago.procesando) return;
        if (b.dataset.a === 'volver') return volverA('pedido');
        if (b.dataset.a === 'pagar') return intentarPagar();
      };
      app.onchange = e => {
        if (e.target.name === 'medio' && !pago.procesando) { pago.medio = e.target.value; actualizarTotalPago(); }
      };
      const det = $('.rif', app), rif = $('#rif'), razon = $('#razon');
      det.addEventListener('toggle', () => { pago.rifAbierto = det.open; if (det.open) razon.scrollIntoView({ block: 'center', behavior: 'auto' }); });
      razon.addEventListener('input', () => { pago.razon = razon.value; $('#razon-err').textContent = ''; razon.removeAttribute('aria-invalid'); });
      razon.addEventListener('blur', () => { const n = normalizarRazon(razon.value); if (n) { razon.value = n; pago.razon = n; } });
      razon.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); rif.focus(); } });
      rif.addEventListener('input', () => { pago.rif = rif.value; $('#rif-err').textContent = ''; rif.removeAttribute('aria-invalid'); });
      rif.addEventListener('blur', () => { const n = normalizarRif(rif.value); if (n) { rif.value = n; pago.rif = n; } });
      rif.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); rif.blur(); } });
    },
    salir() { if (pago.procesando) cancelarPago('El pago no se completó porque saliste de la pantalla. No se cobró nada.'); }
  };
  function actualizarTotalPago() {
    const t = totales(cartTotal(), pago.medio);
    $('#pg-bs').textContent = bs(t.total); $('#pg-ref').textContent = 'Ref. ' + refUsd(t.total);
    $('#pg-pagar').textContent = 'Pagar ' + bs(t.total);
    $('#pg-igtf').innerHTML = bloqueIgtf(t);
    posicionarFlotantes();
    anunciar('Total a pagar: ' + bs(t.total) + '.');
  }
  // Si algo se agota mientras la persona está en Pagar, vuelve a Tu pedido con el motivo
  onChange(w => {
    if (w !== 'soldout' || vistaActual !== 'pago' || !hayNoDisponibles()) return;
    if (pago.procesando) cancelarPago('');
    const l = store.cart.find(x => !disponible(ITEM[x.id]));
    ir('pedido', { reemplazar: true });
    aviso(nombreDe(ITEM[l.id]) + ' se acaba de agotar. Quítalo para poder pagar.');
  });

  /* Pedidos de esta mesa, con todo lo que necesita el comprobante */
  const misPedidos = [];

  /* Factura: los dos campos vacíos = sin factura; si hay uno, hacen falta los dos.
     Devuelve { rif, razon } (vacíos sin factura) o null si hay un error, con el foco en el primer campo a corregir. */
  function validarFactura() {
    const rifI = $('#rif'), razI = $('#razon');
    pago.rif = rifI.value; pago.razon = razI.value; pago.rifAbierto = $('.rif').open;
    const rifC = pago.rifAbierto ? pago.rif.trim() : '', razC = pago.rifAbierto ? pago.razon.trim() : '';
    if (!rifC && !razC) return { rif: '', razon: '' };
    const marcar = (i, err, txt) => { $(err).textContent = txt; i.setAttribute('aria-invalid', 'true'); };
    const razon = razC ? normalizarRazon(razC) : null, rif = rifC ? normalizarRif(rifC) : null;
    if (!razon) marcar(razI, '#razon-err', razC ? 'Escribe el nombre o la razón social completa.' : 'Escribe el nombre o la razón social para la factura.');
    if (!rif) marcar(rifI, '#rif-err', rifC ? 'Revisa el RIF o la cédula. Ejemplos: J-12345678-9 o V-12345678.' : 'Escribe el RIF o la cédula para la factura.');
    if (!razon || !rif) { (!razon ? razI : rifI).focus(); return null; }
    razI.value = razon; pago.razon = razon; rifI.value = rif; pago.rif = rif;
    return { rif: rif, razon: razon };
  }

  function intentarPagar() {
    const fac = validarFactura(); if (fac === null) return;
    const t = totales(cartTotal(), pago.medio);
    if (pago.medio === 'movil') return datosPagoMovil(t, fac);
    procesar(t, fac);
  }

  /* Pago móvil: los datos del local, con copiar, antes de confirmar */
  function datosPagoMovil(t, fac) {
    const pm = CONFIG.pagoMovil, montoBs = num(t.total * CONFIG.tasa.bs);
    const fila = (et, valor, copiar) => '<dt>' + et + '</dt><dd><span>' + esc(valor) + '</span>' +
      (copiar ? '<button type="button" class="btn-copiar" data-a="copiar" data-valor="' + esc(copiar) + '" aria-label="Copiar ' + esc(et.toLowerCase()) + '">' + ic('copiar') + 'Copiar</button>' : '') + '</dd>';
    const n = abrirHoja(
      '<section class="hoja" role="dialog" aria-modal="true" aria-labelledby="pm-t" aria-describedby="pm-d">' +
      '<span class="hoja-asa" aria-hidden="true"></span>' +
      '<div class="hoja-cab"><div><h2 id="pm-t" class="hoja-t" data-titulo>Paga ' + bs(t.total) + ' por Pago móvil</h2>' +
      '<p id="pm-d" class="hoja-sub">Hazlo desde la app de tu banco con estos datos y vuelve aquí.</p></div>' +
      '<button type="button" class="btn btn-icono" data-a="cerrar" aria-label="Cerrar sin pagar">' + ic('cerrar') + '</button></div>' +
      '<dl class="pm-datos">' + fila('Banco', pm.banco) + fila('Teléfono', pm.telefono, pm.telefono.replace(/\D/g, '')) +
      fila('RIF', pm.rif, pm.rif) + fila('Monto', 'Bs ' + montoBs, montoBs.replace(/\./g, '')) + '</dl>' +
      '<p class="pg-demo">Demo: estos datos son de ejemplo y el pago es simulado.</p>' +
      '<div class="hoja-acciones"><button type="button" class="btn btn-principal" data-a="pm-listo">Ya hice el pago móvil</button>' +
      '<button type="button" class="btn btn-secundario" data-a="cerrar">Cancelar</button></div></section>', { desde: $('#pg-pagar') });
    n.addEventListener('click', e => {
      const b = e.target.closest('[data-a]'); if (!b) return;
      if (b.dataset.a === 'cerrar') return cerrarHoja();
      if (b.dataset.a === 'copiar') return copiar(b.dataset.valor, b);
      if (b.dataset.a === 'pm-listo') { cerrarHoja(); procesar(t, fac); }
    });
  }
  function copiar(texto, boton) {
    const listo = () => { boton.lastChild.textContent = 'Copiado'; anunciar('Copiado: ' + texto + '.'); setTimeout(() => { if (document.contains(boton)) boton.lastChild.textContent = 'Copiar'; }, 1800); };
    const fallo = () => aviso('No pudimos copiar. Anótalo a mano: ' + texto + '.');
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(texto).then(listo, fallo);
    else {
      try {
        const ta = document.createElement('textarea'); ta.value = texto; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
        document.body.appendChild(ta); ta.select(); const ok = document.execCommand('copy'); ta.remove();
        if (ok) listo(); else fallo();
      } catch (er) { fallo(); }
    }
  }

  function estadoBoton(procesando) {
    const btn = $('#pg-pagar'), can = $('#pg-cancelar'); if (!btn) return;
    if (procesando) { btn.setAttribute('aria-disabled', 'true'); btn.setAttribute('aria-busy', 'true'); btn.textContent = 'Procesando pago'; can.hidden = false; }
    else { btn.removeAttribute('aria-disabled'); btn.removeAttribute('aria-busy'); btn.textContent = 'Pagar ' + bs(totales(cartTotal(), pago.medio).total); can.hidden = true; }
    $$('input[name=medio]', app).forEach(i => { i.disabled = procesando; });
    $('#rif').disabled = procesando; $('#razon').disabled = procesando;
    posicionarFlotantes();
  }
  function cancelarPago(mensaje) {
    if (!pago.procesando) return;
    clearTimeout(pago.t); pago.procesando = false;
    estadoBoton(false);
    if (mensaje) aviso(mensaje);
    const b = $('#pg-pagar'); if (b) b.focus();
  }
  function procesar(t, fac) {
    const err = $('#pg-error');
    pago.procesando = true; err.hidden = true; err.textContent = '';
    estadoBoton(true);
    anunciar('Procesando pago.');
    pago.t = setTimeout(() => {
      pago.procesando = false;
      if (pago.fallosPendientes > 0) {            // error recuperable de ejemplo (?fallo=1)
        pago.fallosPendientes--;
        estadoBoton(false);
        err.textContent = 'No se pudo completar el pago. No se cobró nada. Intenta de nuevo.'; err.hidden = false;
        posicionarFlotantes();
        $('#pg-pagar').focus(); return;
      }
      const lineas = store.cart.map(l => Object.assign({}, l, { nombre: nombreDe(ITEM[l.id]), unit: unitOf(l) }));
      const order = makeOrder({ table: store.table, mine: true, total: t.total, paidIn: pago.medio === 'divisas' ? 'USD' : 'VES',
        lines: store.cart.reduce((a, l) => a.concat(kdsLines(l)), []) });
      const p = { order: order, lineas: lineas, totales: t, medio: pago.medio, rif: fac.rif, razon: fac.razon, cuando: order.createdAt,
        tasa: CONFIG.tasa.bs, tasaFecha: CONFIG.tasa.fecha, cancelado: null, proximo: order.createdAt + PRIMER_PASO_MS };
      misPedidos.push(p);
      verPedido(order.id);
      store.cart.length = 0; emit('cart'); emit('orders');
      ir('seguimiento', { reemplazar: true });
      anunciar((medioDe(p.medio).pagado ? 'Pago listo. ' : '') + 'Recibimos tu pedido ' + order.id + '.');
    }, PROCESO_MS);
  }
