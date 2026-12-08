
  /* =====================================================================
     3. HOJAS: producto (agregar y editar), edad y confirmaciones
     Una sola hoja a la vez, con trampa de foco, Esc, clic fuera, botón atrás del teléfono y retorno de foco.
     ===================================================================== */
  const hojas = document.createElement('div');
  hojas.id = 'hojas';
  document.body.appendChild(hojas);

  const SALIDA_MS = 240;   // duración de la salida de la hoja (igual que en 80-pulido.css)
  let salidaT = 0;
  const FOCOS = 'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), summary, [tabindex]:not([tabindex="-1"])';
  function abrirHoja(html, opc) {
    if (hojaAbierta) cerrarHoja({ sinFoco: true, mantenerHistoria: true });
    clearTimeout(salidaT);
    hojas.innerHTML = '<div class="velo" data-velo></div>' + html;   // también quita una hoja que estaba bajando
    const nodo = $('.hoja', hojas);
    hojaAbierta = { nodo: nodo, devolver: opc.desde || document.activeElement, alCerrar: opc.alCerrar || null };
    if (!historial.entradaHoja) { history.pushState({ hoja: true }, '', location.href); historial.entradaHoja = true; }
    app.inert = true; app.setAttribute('aria-hidden', 'true');
    $('#deshacer').inert = true;
    document.body.classList.add('con-hoja');
    const t = $('[data-titulo]', nodo); t.setAttribute('tabindex', '-1'); t.focus({ preventScroll: true });
    return nodo;
  }
  /* opc: sinFoco (no devolver el foco), mantenerHistoria (otra hoja la reemplaza),
     desdeHistoria (la cerró el botón atrás), silencio (no correr alCerrar) */
  function cerrarHoja(opc) {
    opc = opc || {};
    if (!hojaAbierta) return;
    const h = hojaAbierta; hojaAbierta = null;
    if (h.alCerrar && !opc.silencio) h.alCerrar();
    // La hoja baja y el velo se desvanece; si otra hoja la reemplaza o hay movimiento reducido, se quita al instante
    const nodos = Array.from(hojas.children);
    if (opc.mantenerHistoria || reducido()) hojas.innerHTML = '';
    else {
      nodos.forEach(x => { x.classList.add('saliendo'); x.inert = true; x.setAttribute('aria-hidden', 'true'); });
      clearTimeout(salidaT);
      salidaT = setTimeout(() => nodos.forEach(x => x.remove()), SALIDA_MS);
    }
    app.inert = false; app.removeAttribute('aria-hidden');
    $('#deshacer').inert = false;
    document.body.classList.remove('con-hoja');
    if (historial.entradaHoja && !opc.desdeHistoria && !opc.mantenerHistoria) volverHistorial();
    if (!opc.sinFoco && h.devolver && document.contains(h.devolver)) h.devolver.focus();
  }
  document.addEventListener('keydown', e => {
    if (!hojaAbierta || (e.target.closest && e.target.closest('#estudio'))) return;
    if (e.key === 'Escape') { e.preventDefault(); cerrarHoja(); return; }
    if (e.key !== 'Tab') return;
    const f = $$(FOCOS, hojaAbierta.nodo).filter(x => x.offsetParent !== null && x.getAttribute('aria-hidden') !== 'true');
    if (!f.length) return;
    const a = document.activeElement, primero = f[0], ultimo = f[f.length - 1];
    if (!hojaAbierta.nodo.contains(a)) { e.preventDefault(); primero.focus(); }
    else if (e.shiftKey && (a === primero || a.hasAttribute('data-titulo'))) { e.preventDefault(); ultimo.focus(); }
    else if (!e.shiftKey && a === ultimo) { e.preventDefault(); primero.focus(); }
  });
  hojas.addEventListener('click', e => { if (e.target.hasAttribute('data-velo')) cerrarHoja(); });

  /* Confirmación genérica (cancelar pedido, etc.). La acción segura es la principal. */
  function confirmar(opc) {
    const n = abrirHoja(
      '<section class="hoja" role="alertdialog" aria-modal="true" aria-labelledby="conf-t" aria-describedby="conf-d">' +
      '<span class="hoja-asa" aria-hidden="true"></span>' +
      '<h2 id="conf-t" class="hoja-t" data-titulo>' + esc(opc.titulo) + '</h2>' +
      '<p id="conf-d" class="hoja-texto">' + esc(opc.texto) + '</p>' +
      '<div class="hoja-acciones"><button type="button" class="btn btn-principal" data-a="conf-no">' + esc(opc.seguro) + '</button>' +
      '<button type="button" class="btn btn-secundario btn-peligro" data-a="conf-si">' + esc(opc.peligro) + '</button></div></section>', { desde: opc.desde });
    n.addEventListener('click', e => {
      const b = e.target.closest('[data-a]'); if (!b) return;
      if (b.dataset.a === 'conf-no') cerrarHoja();
      if (b.dataset.a === 'conf-si') { cerrarHoja({ sinFoco: true }); opc.alConfirmar(); }
    });
  }

  /* ---- Alcohol: marcas y confirmación de edad (una vez por mesa) ---- */
  ITEMS.forEach(it => {
    const tragos = ['Breeze Ice Vodka', 'Trago de Whisky 8 años', 'Trago de Whisky 12 años', 'Trago de Ron', 'Trago de Ron Premium'];
    if (['cerveza', 'whiskey', 'rones', 'vinos', 'descorche'].indexOf(it.cat) > -1) it.alcohol = true;
    if (it.cat === 'bebidas' && tragos.indexOf(it.name) > -1) it.alcohol = true;
    if (it.cat === 'promos' && (it.day === 5 || it.day === 6)) it.alcohol = true;      // viernes y sábado
    if (it.name === 'Combo 6') it.alcohol = true;
    if (['Combo 1', 'Combo 2', 'Combo 4', 'Combo 5'].indexOf(it.name) > -1) it.alcoholSi = 'Cervezas';
  });
  let edadConfirmada = false;
  const tieneAlcohol = (it, eleccion) => !!(it.alcohol || (it.alcoholSi && eleccion === it.alcoholSi));

  /* Sí: confirma y sigue. Ver bebidas sin alcohol: no agrega y lleva a Bebidas.
     Esc, atrás o tocar fuera: cancela sin agregar y el foco vuelve a quien abrió. */
  function abrirEdad(alConfirmar, desde) {
    const n = abrirHoja(
      '<section class="hoja" role="alertdialog" aria-modal="true" aria-labelledby="edad-t" aria-describedby="edad-d">' +
      '<span class="hoja-asa" aria-hidden="true"></span><span class="hoja-icono" aria-hidden="true">' + ic('cedula') + '</span>' +
      '<h2 id="edad-t" class="hoja-t" data-titulo>Esta bebida tiene alcohol</h2>' +
      '<p id="edad-d" class="hoja-texto">No vendemos alcohol a menores de 18 años. Confírmalo una vez y no te lo volvemos a preguntar en esta mesa. La barra puede pedir la cédula al entregar.</p>' +
      '<div class="hoja-acciones"><button type="button" class="btn btn-principal" data-a="edad-si">Sí, es para un mayor de edad</button>' +
      '<button type="button" class="btn btn-secundario" data-a="edad-no">Ver bebidas sin alcohol</button></div></section>', { desde: desde });
    n.addEventListener('click', e => {
      const b = e.target.closest('[data-a]'); if (!b) return;
      if (b.dataset.a === 'edad-si') { edadConfirmada = true; cerrarHoja({ sinFoco: true }); alConfirmar(); }
      if (b.dataset.a === 'edad-no') {
        cerrarHoja({ sinFoco: true });
        estadoCarta.y = 0;
        const verBebidas = () => { const b2 = $('[data-a="ir-cat"][data-cat="bebidas"]', app); if (b2) { b2.click(); b2.focus({ preventScroll: true }); } };
        if (vistaActual !== 'carta') { ir('carta'); trasHistorial(() => setTimeout(verBebidas, 60)); } else trasHistorial(verBebidas);
      }
    });
  }

  /* ---- Hoja de producto: agregar (con borrador) o editar una línea del pedido ---- */
  const lugarNota = it => stationOf(it) === 'Barra' ? 'la barra' : 'la cocina';
  const MAX_NOTA = 140;
  const borradores = {};   // lo elegido en una hoja que se cerró sin agregar, por producto

  /* opc.linea: línea del pedido a editar (modo edición) */
  function abrirProducto(it, desde, opc) {
    opc = opc || {};
    const editando = opc.linea || null;
    const previo = editando || borradores[it.id] || {};
    const est = {
      variant: previo.variant || (it.variants ? it.variants[0].label : null),
      choice: previo.choice || (it.opts ? it.opts[0].choices[0] : null),
      addons: (previo.addons || []).slice(), qty: previo.qty || 1, notes: previo.notes || ''
    };
    const nom = nombreDe(it), unidad = () => unitOf({ id: it.id, variant: est.variant, addons: est.addons });
    const subtitulo = () => {
      const base = it.cat === 'cerveza' ? 'Cerveza.' : descDe(it);
      return base + (tieneAlcohol(it, est.choice) ? (base ? ' ' : '') + 'Tiene alcohol.' : '');
    };
    const tarjeta = (name, valor, titulo, sel, precio) =>
      '<label class="opc"><input type="radio" name="' + name + '" value="' + esc(valor) + '"' + (sel ? ' checked' : '') + '>' +
      '<span class="opc-c"><span class="opc-t">' + esc(titulo) + ic('check', 'opc-ok') + '</span>' +
      (precio != null ? '<span class="opc-bs">' + bs(precio) + '</span><span class="opc-ref">Ref. ' + refUsd(precio) + '</span>' : '') + '</span></label>';
    const pres = it.variants ? '<fieldset class="opciones"><legend>Presentación</legend>' + it.variants.map(v => tarjeta('pres', v.label, v.label, v.label === est.variant, v.price)).join('') + '</fieldset>' : '';
    const opts = (it.opts || []).map(o => '<fieldset class="opciones"><legend>' + esc(o.label) + '</legend>' + o.choices.map(c => tarjeta('opt', c, c, c === est.choice, null)).join('') + '</fieldset>').join('');
    const extras = it.addons ? '<fieldset class="extras"><legend>Extras</legend>' + it.addons.map(a =>
      '<label class="extra"><input type="checkbox" name="extra" value="' + esc(a.id) + '"' + (est.addons.indexOf(a.id) > -1 ? ' checked' : '') + '><span class="extra-c"><span class="extra-caja" aria-hidden="true">' + ic('check') + '</span>' +
      '<span class="extra-t">' + esc(a.label.replace('Agrega tu ', '').replace(/^./, c => c.toUpperCase())) + '</span><span class="extra-p">+ ' + bs(a.price) + '</span></span></label>').join('') + '</fieldset>' : '';
    const clave = fotoDe(it);
    let guardado = false;
    const html =
      '<section class="hoja' + (clave ? ' hoja-con-foto' : '') + '" role="dialog" aria-modal="true" aria-labelledby="hoja-t" aria-describedby="hoja-sub">' +
      (clave ? '<div class="hoja-media" style="background-image:url(' + FOTO_DIR + clave + '-480.webp)">' + foto(clave, 'grande', '', 'hoja-img') +
        '<span class="hoja-ref">Foto de referencia</span></div>' : '') +
      '<span class="hoja-asa" aria-hidden="true"></span>' +
      '<div class="hoja-cab"><div><h2 id="hoja-t" class="hoja-t" data-titulo>' + esc(nom) + '</h2><p class="hoja-sub" id="hoja-sub">' + esc(subtitulo()) + '</p></div>' +
      '<button type="button" class="btn btn-icono" data-a="cerrar" aria-label="Cerrar' + (editando ? ' sin guardar cambios' : '') + '">' + ic('cerrar') + '</button></div>' +
      '<div class="hoja-cuerpo">' + pres + opts + extras +
      '<div class="nota"><label for="nota-t">Nota para ' + lugarNota(it) + ' <span>(opcional)</span></label>' +
      '<textarea id="nota-t" rows="2" maxlength="' + MAX_NOTA + '" aria-describedby="nota-c" placeholder="' + (stationOf(it) === 'Barra' ? 'Ej.: con vasos para 4' : 'Ej.: sin cebolla') + '">' + esc(est.notes) + '</textarea>' +
      '<p id="nota-c" class="nota-cuenta"></p></div>' +
      (editando ? '<button type="button" class="btn-quitar" data-a="quitar">' + ic('agotado') + 'Quitar del pedido</button>' : '') + '</div>' +
      '<p id="hoja-err" class="hoja-err" role="alert" hidden></p>' +
      '<div class="hoja-pie"><div class="cant-hoja" role="group" aria-label="Cantidad">' +
      '<button type="button" data-a="menos" aria-label="Quitar uno">' + ic('menos') + '</button><output id="cant-n" aria-live="polite">' + est.qty + '</output>' +
      '<button type="button" data-a="mas" aria-label="Agregar uno">' + ic('mas') + '</button></div>' +
      '<button type="button" class="btn btn-principal" id="hoja-ok" data-a="ok"></button></div></section>';
    const opcHoja = { desde: desde, alCerrar: () => { if (!editando && !guardado) borradores[it.id] = Object.assign({}, est, { addons: est.addons.slice() }); } };

    /* Si se abre desde una tarjeta con foto, la foto "viaja" hasta la hoja (View Transitions). Sin soporte o con
       movimiento reducido, la hoja simplemente sube como siempre. */
    const tarj = desde && desde.closest ? desde.closest('.tarjeta') : null;
    const origen = tarj ? $('.tarjeta-media', tarj) : null;
    if (clave && origen && document.startViewTransition && !reducido()) {
      let nodo = null;
      // La hoja entera sube desde el borde (grupo "hoja") mientras la foto viaja desde la tarjeta (grupo "foto-producto")
      origen.style.viewTransitionName = 'foto-producto';
      const vt = document.startViewTransition(() => {
        origen.style.viewTransitionName = '';
        nodo = abrirHoja(html, opcHoja); cablear(nodo);
        nodo.classList.add('sin-entrada');            // la animación la hace la transición, no el CSS de la hoja
        nodo.style.viewTransitionName = 'hoja';
        const m = $('.hoja-media', nodo); if (m) m.style.viewTransitionName = 'foto-producto';
      });
      vt.finished.finally(() => {
        if (!nodo) return;
        nodo.style.viewTransitionName = '';
        const m = $('.hoja-media', nodo); if (m) m.style.viewTransitionName = '';
      });
      return;
    }
    cablear(abrirHoja(html, opcHoja));

    function cablear(n) {
    const ok = $('#hoja-ok', n), cant = $('#cant-n', n), nota = $('#nota-t', n), cuenta = $('#nota-c', n), err = $('#hoja-err', n);
    const pintar = () => {
      cant.textContent = est.qty;
      $('[data-a="menos"]', n).setAttribute('aria-disabled', String(est.qty <= 1));
      $('[data-a="mas"]', n).setAttribute('aria-disabled', String(est.qty >= MAX_CANT));
      ok.textContent = (editando ? 'Guardar por ' : 'Agregar por ') + bs(unidad() * est.qty);
      $('#hoja-sub', n).textContent = subtitulo();
      const quedan = MAX_NOTA - est.notes.length;
      cuenta.textContent = quedan <= 30 ? (quedan === 1 ? 'Te queda 1 carácter.' : 'Te quedan ' + quedan + ' caracteres.') : '';
    };
    pintar();
    n.addEventListener('change', e => {
      if (e.target.name === 'pres') est.variant = e.target.value;
      if (e.target.name === 'opt') est.choice = e.target.value;
      if (e.target.name === 'extra') est.addons = $$('input[name=extra]:checked', n).map(x => x.value);
      pintar();
    });
    nota.addEventListener('input', () => { est.notes = nota.value.slice(0, MAX_NOTA); pintar(); });
    n.addEventListener('click', e => {
      const b = e.target.closest('[data-a]'); if (!b) return;
      const a = b.dataset.a;
      if (a === 'cerrar') return cerrarHoja();
      if (a === 'menos') { est.qty = Math.max(1, est.qty - 1); return pintar(); }
      if (a === 'mas') { est.qty = Math.min(MAX_CANT, est.qty + 1); return pintar(); }
      if (a === 'quitar') {
        guardado = true;
        cerrarHoja({ sinFoco: true, silencio: true });
        quitarLinea(editando.key);
        return;
      }
      if (a !== 'ok') return;
      if (!disponible(it)) {
        err.textContent = (store.soldOut.has(it.id) ? nom + ' se acaba de agotar.' : 'Esta promo ya no está disponible hoy.') + (editando ? ' Puedes quitarla del pedido.' : ' Elige otra cosa de la carta.');
        err.hidden = false; ok.setAttribute('aria-disabled', 'true'); return;
      }
      const d = { id: it.id, qty: est.qty, variant: est.variant, choice: est.choice, addons: est.addons.slice(), notes: est.notes.trim() };
      guardado = true;
      cerrarHoja({ sinFoco: true, silencio: true, mantenerHistoria: tieneAlcohol(it, d.choice) && !edadConfirmada });
      const conEdad = accion => { if (tieneAlcohol(it, d.choice) && !edadConfirmada) abrirEdad(accion, desde); else accion(); };
      if (editando) {
        conEdad(() => { reemplazarLinea(editando.key, d); anunciar('Guardamos los cambios de ' + nom + '.'); });
      } else {
        // El borrador se guarda hasta que el producto entra de verdad al pedido (la edad puede cancelarse)
        borradores[it.id] = Object.assign({}, est, { addons: est.addons.slice() });
        GANCHOS.agregar(d, it, () => {
          delete borradores[it.id];
          refrescarCarta({ id: it.id, a: 'abrir', zona: zonaDe(desde) });
          anunciar('Agregaste ' + nom + '. ' + plural(cartCount(), 'producto', 'productos') + ', ' + bs(cartTotal()) + '.');
        }, desde);
      }
    });
    }
  }

  /* Enlaces con la carta: abrir hoja y agregar (con confirmación de edad si hace falta) */
  GANCHOS.abrirProducto = abrirProducto;
  GANCHOS.agregar = function (d, it, despues, desde) {
    const sigue = () => { sumar(d); if (despues) despues(); };
    if (tieneAlcohol(it, d.choice) && !edadConfirmada) abrirEdad(sigue, desde);
    else sigue();
  };

  /* Cambia una línea editada; si queda igual a otra existente, las une */
  function reemplazarLinea(key, d) {
    const i = store.cart.findIndex(l => l.key === key); if (i < 0) return;
    const addons = d.addons.slice().sort();
    const nueva = [d.id, d.variant || '', d.choice || '', addons.join('+'), d.notes].join('|');
    const otra = store.cart.findIndex((l, j) => j !== i && l.key === nueva);
    if (otra > -1) { store.cart[otra].qty = Math.min(MAX_CANT, store.cart[otra].qty + d.qty); store.cart.splice(i, 1); }
    else store.cart[i] = { key: nueva, id: d.id, qty: d.qty, variant: d.variant || null, choice: d.choice || null, addons: addons, notes: d.notes };
    emit('cart');
    if (typeof repintarPedido === 'function') repintarPedido({ key: otra > -1 ? store.cart[otra > i ? otra - 1 : otra].key : nueva, a: 'editar' });
  }

  /* ---- Quitar con "Deshacer" (5 s). Nada se borra sin poder volver atrás. ---- */
  const deshacerEl = $('#deshacer');
  let deshacer = null;
  function cerrarDeshacer() { if (deshacer) { clearTimeout(deshacer.t); deshacer = null; } deshacerEl.hidden = true; deshacerEl.innerHTML = ''; }
  function ofrecerDeshacer(linea, idx) {
    cerrarDeshacer();
    const nom = nombreDe(ITEM[linea.id]);
    deshacer = { linea: linea, idx: idx, t: setTimeout(() => desvanecer(deshacerEl, cerrarDeshacer), 5000) };
    deshacerEl.innerHTML = '<span>Quitaste ' + esc(nom) + '</span><button type="button" data-a="deshacer">Deshacer</button>';
    deshacerEl.classList.remove('saliendo');
    deshacerEl.hidden = false;
    posicionarFlotantes();
    anunciar('Quitaste ' + nom + '. Puedes deshacerlo durante 5 segundos.');
  }
  deshacerEl.addEventListener('click', e => {
    if (!e.target.closest('[data-a="deshacer"]') || !deshacer) return;
    const d = deshacer; cerrarDeshacer();
    const ya = store.cart.find(l => l.key === d.linea.key);
    if (ya) ya.qty = Math.min(MAX_CANT, ya.qty + d.linea.qty);
    else store.cart.splice(Math.min(d.idx, store.cart.length), 0, d.linea);
    emit('cart');
    anunciar('Volvió ' + nombreDe(ITEM[d.linea.id]) + ' a tu pedido.');
    // El foco vuelve al control de la línea recuperada
    const sel = vistaActual === 'pedido' ? '.lp[data-key="' + CSS.escape(d.linea.key) + '"] [data-a="menos"]' : '.prod[data-id="' + CSS.escape(d.linea.id) + '"] .p-der button, .promo[data-id="' + CSS.escape(d.linea.id) + '"] .promo-pie button';
    const b = $(sel, app); if (b) b.focus();
  });
  function quitarLinea(key) {
    const i = store.cart.findIndex(l => l.key === key); if (i < 0) return;
    const copia = Object.assign({}, store.cart[i]);
    setLineQty(key, 0); ofrecerDeshacer(copia, i);
  }
  function cambiarCantidad(key, delta) {
    const i = store.cart.findIndex(l => l.key === key); if (i < 0) return;
    const l = store.cart[i];
    if (l.qty + delta <= 0) quitarLinea(key);
    else setLineQty(key, Math.min(MAX_CANT, l.qty + delta));
  }
