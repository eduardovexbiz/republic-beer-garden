
  /* =====================================================================
     NÚCLEO DE LA INTERFAZ: iconos, avisos, mesa, vistas e historial
     ===================================================================== */
  const ic = (id, cls) => '<svg class="ic' + (cls ? ' ' + cls : '') + '" aria-hidden="true" focusable="false"><use href="#i-' + id + '"/></svg>';
  const app = $('#app');
  const vivo = $('#vivo');        // región aria-live (anuncios para lector de pantalla)
  const avisoEl = $('#aviso');    // aviso visible breve
  const reducido = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const desplazamiento = () => (reducido() ? 'auto' : 'smooth');
  let avisoT = 0;
  function anunciar(txt) { vivo.textContent = ''; setTimeout(() => { vivo.textContent = txt; }, 30); }
  /* Salida suave de un elemento flotante; luego corre fin (ocultar, limpiar) */
  function desvanecer(el, fin) {
    if (reducido() || el.hidden) { fin(); return; }
    el.classList.add('saliendo');
    setTimeout(() => { el.classList.remove('saliendo'); fin(); }, 200);
  }
  function aviso(txt) {
    avisoEl.classList.remove('saliendo');
    avisoEl.textContent = txt; avisoEl.hidden = false;
    posicionarFlotantes();
    anunciar(txt);
    clearTimeout(avisoT);
    avisoT = setTimeout(() => desvanecer(avisoEl, () => { avisoEl.hidden = true; }), 3600);
  }
  /* Los avisos flotan por encima de la barra o del pie fijo de cada pantalla, nunca encima de un botón */
  function posicionarFlotantes() {
    const pie = $('.pie-fijo', app) || $('#barra:not([hidden])', app);
    const alto = pie ? Math.ceil(innerHeight - pie.getBoundingClientRect().top) : 0;
    const base = Math.max(12, alto + 8);
    document.documentElement.style.setProperty('--sobre-pie', base + 'px');
  }

  /* La mesa llega en la URL (?mesa=12). Sin parámetro válido, se pide el número. */
  const mesaValida = v => /^\d{1,2}$/.test(String(v)) && +v >= 1 && +v <= CONFIG.tables;
  let mesaRechazada = null;   // valor de ?mesa= que no corresponde a ninguna mesa
  const leerMesa = () => { const m = new URLSearchParams(location.search).get('mesa'); mesaRechazada = (m !== null && !mesaValida(m)) ? m : null; return mesaValida(m) ? +m : null; };
  function fijarMesa(n) {
    store.table = n;
    const u = new URL(location.href); u.searchParams.set('mesa', n);
    history.replaceState(history.state, '', u.pathname + u.search + location.hash);
  }
  let ultimoMesonero = 0;
  function llamarMesonero() {   // simulado
    const ahora = Date.now();
    if (ahora - ultimoMesonero < 60000) { aviso('Ya le avisamos a tu mesonero hace un momento. Mesa ' + store.table + '.'); return; }
    ultimoMesonero = ahora;
    aviso('Avisamos a tu mesonero. Mesa ' + store.table + '.');
  }

  /* ---- Vistas ---- */
  const VISTAS = {};
  const TITULOS = { inicio: 'Bienvenida', mesa: 'Elige tu mesa', carta: 'Carta', pedido: 'Tu pedido', pago: 'Pagar', seguimiento: 'Seguimiento', comprobante: 'Comprobante' };
  let vistaActual = '', vistaPrevia = '';

  /* Historial: cada pantalla es una entrada (#carta, #pedido...). Cada hoja abierta suma una entrada propia,
     así el botón atrás del teléfono cierra la hoja en vez de salir de la pantalla. history.back() es asíncrono:
     mientras vuelve, cualquier navegación espera en cola para no perderse. */
  const historial = { volviendo: false, cola: null, despues: [], entradaHoja: false, t: 0 };
  // La app decide el scroll de cada pantalla (la carta recuerda el suyo); el navegador no debe restaurarlo al ir atrás.
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  let hojaAbierta = null;   // { nodo, devolver, alCerrar } de la hoja visible (ver 70-hojas.js)
  function volverHistorial() {
    historial.volviendo = true;
    clearTimeout(historial.t);
    historial.t = setTimeout(terminarVuelta, 700);   // por si el navegador no avisa
    history.back();
  }
  function terminarVuelta() {
    clearTimeout(historial.t);
    historial.volviendo = false; historial.entradaHoja = false;
    const c = historial.cola; historial.cola = null;
    if (c) ir(c[0], c[1]);
    const d = historial.despues; historial.despues = [];
    d.forEach(fn => fn());
  }
  /* Ejecuta algo cuando termine un retroceso pendiente (por ejemplo, desplazar la carta tras cerrar una hoja) */
  function trasHistorial(fn) { if (historial.volviendo) historial.despues.push(fn); else fn(); }
  function ir(nombre, opc) {
    opc = opc || {};
    if (historial.volviendo) { historial.cola = [nombre, opc]; return; }
    if (opc.reemplazar) { history.replaceState(null, '', location.pathname + location.search + '#' + nombre); mostrar(); return; }
    if (location.hash !== '#' + nombre) location.hash = nombre; else mostrar();
  }
  /* Volver: si la pantalla anterior es la de destino, retrocede en el historial (como el botón atrás); si no, navega. */
  function volverA(nombre) { if (vistaPrevia === nombre && !historial.volviendo) volverHistorial(); else ir(nombre); }
  addEventListener('popstate', () => {
    if (historial.volviendo) { terminarVuelta(); sincronizar(); return; }
    const esHoja = !!(history.state && history.state.hoja);
    if (hojaAbierta && !esHoja) { historial.entradaHoja = false; cerrarHoja({ desdeHistoria: true }); return; }
    if (esHoja && !(hojaAbierta)) { history.replaceState(null, '', location.href); historial.entradaHoja = false; return; }
    historial.entradaHoja = esHoja;
    sincronizar();
  });

  function vistaDestino() {
    let nombre = location.hash.slice(1) || 'inicio';
    if (!VISTAS[nombre]) nombre = 'inicio';
    if (store.table == null && nombre !== 'mesa') nombre = 'mesa';
    return nombre;
  }
  /* La URL siempre dice la mesa actual, aunque se llegue por atrás a una entrada vieja */
  function alinearUrl() {
    if (store.table == null) return;
    const u = new URL(location.href);
    if (u.searchParams.get('mesa') !== String(store.table)) { u.searchParams.set('mesa', store.table); history.replaceState(history.state, '', u.pathname + u.search + u.hash); }
  }
  /* popstate y hashchange pueden llegar los dos (o solo popstate si cambió la query): se pinta una sola vez */
  function sincronizar() { if (vistaDestino() !== vistaActual) mostrar(); else alinearUrl(); }
  function mostrar() {
    const nombre = vistaDestino();
    alinearUrl();
    if (hojaAbierta) cerrarHoja({ desdeHistoria: true, sinFoco: true });
    const antes = VISTAS[vistaActual];
    if (antes && antes.salir) antes.salir(nombre);
    if (!(vistaActual === 'pedido' && nombre === 'carta') && !(vistaActual === 'carta' && nombre === 'pedido')) cerrarDeshacer();
    if (vistaActual && vistaActual !== nombre) vistaPrevia = vistaActual;
    vistaActual = nombre;
    const v = VISTAS[nombre];
    app.onclick = null; app.onchange = null; app.oninput = null; app.onkeydown = null; onscroll = null;
    app.innerHTML = v.pintar();
    if (app.firstElementChild) app.firstElementChild.classList.add('entrando');   // animación de entrada solo al navegar
    document.body.dataset.vista = nombre;
    document.title = (TITULOS[nombre] || 'Pide desde tu mesa') + (store.table ? ' · Mesa ' + store.table : '') + ' · Republic Beer Garden';
    window.scrollTo(0, 0);
    if (v.montar) v.montar();
    const h = $('[data-foco]', app);
    if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }
    posicionarFlotantes();
  }
  addEventListener('hashchange', sincronizar);
  addEventListener('resize', () => posicionarFlotantes());

  /* Controles reutilizables */
  const botonCant = (accion, id, etiqueta, icono, apagado) =>
    '<button type="button" data-a="' + accion + '" data-id="' + esc(id) + '" aria-label="' + esc(etiqueta) + '"' + (apagado ? ' aria-disabled="true"' : '') + '>' + ic(icono) + '</button>';
  const MAX_CANT = 99;
