
  /* =====================================================================
     MODO ESTUDIO DE USABILIDAD (?estudio=1)
     Registra en memoria lo que hace el participante, guía al moderador tarea por tarea
     y exporta los resultados (JSON y CSV). Sin datos personales y sin almacenamiento del navegador:
     al cerrar la página, lo no descargado se pierde (la página lo advierte).
     Sin el parámetro, nada de esto se ejecuta.
     ===================================================================== */
  if (new URLSearchParams(location.search).get('estudio') === '1') (function () {
    const VERSION = 1;
    const T0 = Date.now();
    const ahora = () => Date.now() - T0;

    /* ---- Tareas: lo que el moderador lee en voz alta y cómo se reconoce que se cumplió ---- */
    const lineaDe = id => store.cart.find(l => l.id === id);
    const hubo = (tipo, prueba) => sesion.eventos.some(e => e.tipo === tipo && e.tarea === tareaActual().id && (!prueba || prueba(e)));
    const TAREAS = [
      { id: 'T1', titulo: 'Precio de una cerveza sola',
        guion: 'Quieres una Polarcita, pero sola, no el tobo. Averigua cuánto cuesta.',
        criterio: () => hubo('opcion', e => /Polarcita/.test(e.detalle) && /Unidad/.test(e.detalle)) },
      { id: 'T2', titulo: 'Hamburguesa con un extra',
        guion: 'Pide una Bacon Burger con papas fritas extra.',
        criterio: () => { const l = store.cart.find(x => x.id === 'hamburguesas-bacon-burger' && (x.addons || []).indexOf('papas') > -1); return !!l; } },
      { id: 'T3', titulo: 'Bebida con nota para la barra',
        guion: 'Pide un tobo de Polarcita y pide que te traigan vasos para 4.',
        criterio: () => store.cart.some(l => l.id === 'cerveza-polarcita' && l.variant === 'Tobo de 10' && /4/.test(l.notes || '')) },
      { id: 'T4', titulo: 'Corregir una línea del pedido',
        guion: 'Te equivocaste: son 6 personas. Cambia lo de los vasos sin borrar el tobo.',
        criterio: () => hubo('linea-editada') && store.cart.some(l => l.id === 'cerveza-polarcita' && /6/.test(l.notes || '')) },
      { id: 'T5', titulo: 'Quitar y recuperar',
        guion: 'Quita la Bacon Burger del pedido. Ahora imagina que te arrepentiste: recupérala.',
        criterio: () => hubo('deshacer-usado') && !!lineaDe('hamburguesas-bacon-burger') },
      { id: 'T6', titulo: 'Pagar con factura',
        guion: 'Paga con Pago móvil y pide factura a nombre de Inversiones Caroní, C.A., RIF J-12345678-9. El pago es de prueba.',
        criterio: () => misPedidos.some(p => p.medio === 'movil' && p.rif === 'J-12345678-9' && /caron/i.test(p.razon) && p.cuando >= T0 + tareaActual().inicio) },
      { id: 'T7', titulo: 'Seguir el pedido y pedir ayuda',
        guion: 'Dime en qué va tu pedido. Luego llama al mesonero desde el teléfono.',
        criterio: () => hubo('vista', e => e.detalle === 'seguimiento') || hubo('vista-inicial', e => e.detalle === 'seguimiento') ? hubo('mesonero') : false },
      { id: 'T8', titulo: 'Otra ronda',
        guion: 'Se acabaron las cervezas. Pide otra ronda igual a la anterior.',
        criterio: () => hubo('toque', e => /^Pedir otra ronda/.test(e.detalle)) && !!lineaDe('cerveza-polarcita') },
      { id: 'T9', titulo: 'Cancelar un pedido',
        guion: 'Paga esa ronda con tarjeta de débito. Justo después te avisan que ya no la quieren: cancélala.',
        criterio: () => misPedidos.some(p => p.cancelado && p.cancelado >= T0 + tareaActual().inicio) },
      { id: 'T10', titulo: 'Guardar el comprobante',
        guion: 'Busca el comprobante de tu primer pedido y guárdalo.',
        criterio: () => hubo('toque', e => e.detalle === 'Guardar comprobante') }
    ];
    const SUS = [
      'Creo que me gustaría usar esta app con frecuencia.',
      'La app me pareció más complicada de lo necesario.',
      'La app me pareció fácil de usar.',
      'Creo que necesitaría ayuda de alguien para poder usarla.',
      'Las distintas partes de la app funcionan bien juntas.',
      'Encontré demasiadas cosas que no cuadraban en la app.',
      'Imagino que la mayoría de la gente aprendería a usarla muy rápido.',
      'La app me pareció muy incómoda de usar.',
      'Me sentí con confianza al usar la app.',
      'Tuve que aprender muchas cosas antes de poder usarla.'
    ];
    const RESULTADOS = [['logro', 'Lo logró solo'], ['ayuda', 'Con ayuda'], ['no', 'No lo logró']];

    /* ---- Sesión ---- */
    const sesion = {
      version: VERSION, participante: '', inicio: new Date(T0).toISOString(), fin: null,
      dispositivo: { ancho: innerWidth, alto: innerHeight, tactil: matchMedia('(pointer: coarse)').matches, movimientoReducido: reducido() },
      tareas: TAREAS.map(t => ({ id: t.id, titulo: t.titulo, estado: 'pendiente', inicio: null, fin: null, duracionMs: null, resultado: null, seq: null, criterioCumplido: null, notas: '',
        metricas: { toques: 0, toquesMuertos: 0, atras: 0, errores: 0, deshacer: 0, hojasCanceladas: 0 } })),
      sus: SUS.map(() => null), comentarios: '', eventos: []
    };
    let indice = -1;               // tarea en curso
    let finTentativo = null;       // cuando el moderador abre el panel durante una tarea
    let exportado = true;          // si hay cambios sin descargar
    const tareaActual = () => indice > -1 ? sesion.tareas[indice] : { id: null, inicio: 0 };
    function registrar(tipo, detalle) {
      const t = tareaActual();
      sesion.eventos.push({ t: ahora(), tarea: t.id, vista: vistaActual, tipo: tipo, detalle: detalle == null ? '' : String(detalle).slice(0, 160) });
      exportado = false;
      if (t.id && t.estado === 'en curso') {
        const m = t.metricas;
        if (tipo === 'toque') m.toques++;
        if (tipo === 'toque-muerto') { m.toques++; m.toquesMuertos++; }
        if (tipo === 'atras-sistema') m.atras++;
        if (tipo === 'error') m.errores++;
        if (tipo === 'deshacer-usado') m.deshacer++;
        if (tipo === 'hoja-cierra' && /^(x|esc|fuera|atrás)$/.test(detalle)) m.hojasCanceladas++;
      }
    }

    /* ---- Instrumentación: envuelve funciones de la app sin cambiar lo que hacen ---- */
    const _mostrar = mostrar;
    mostrar = function () { const r = _mostrar.apply(this, arguments); sellar(); registrar('vista', vistaActual); return r; };
    const _aviso = aviso;
    aviso = function (txt) { registrar('aviso', txt); return _aviso.apply(this, arguments); };
    const _mesonero = llamarMesonero;
    llamarMesonero = function () { registrar('mesonero', 'Mesa ' + store.table); return _mesonero.apply(this, arguments); };
    const _ofrecer = ofrecerDeshacer;
    ofrecerDeshacer = function (linea) { registrar('quitar', nombreDe(ITEM[linea.id])); return _ofrecer.apply(this, arguments); };
    const _reemplazar = reemplazarLinea;
    reemplazarLinea = function (key, d) { registrar('linea-editada', nombreDe(ITEM[d.id])); return _reemplazar.apply(this, arguments); };
    /* Botón atrás del teléfono: cada entrada del historial lleva su posición (state.i).
       Un popstate que baja de posición sin que la app lo pida es un "atrás" del participante.
       (Chrome también dispara popstate al navegar por hash: esos no bajan de posición.) */
    let vueltasApp = 0, posicion = 0, maxPos = 0, reemplazando = false;
    function sellar() {
      if (history.state && history.state.i != null) return;
      const i = reemplazando ? posicion : ++maxPos;
      reemplazando = false;
      history.replaceState(Object.assign({}, history.state, { i: i }), '', location.href);
      posicion = i;
    }
    const _volver = volverHistorial;
    volverHistorial = function () { vueltasApp++; return _volver.apply(this, arguments); };
    const _ir = ir;
    ir = function (nombre, opc) { if (opc && opc.reemplazar) reemplazando = true; return _ir.apply(this, arguments); };
    addEventListener('popstate', () => {
      const i = history.state && history.state.i;
      if (i == null) { sellar(); return; }
      if (i < posicion) { if (vueltasApp > 0) vueltasApp--; else registrar('atras-sistema', vistaActual); }
      posicion = i;
    });

    let causaCierre = '';
    const _abrir = abrirHoja;
    abrirHoja = function () { const n = _abrir.apply(this, arguments); sellar(); const t = n && n.querySelector('[data-titulo]'); registrar('hoja-abre', t ? t.textContent : ''); return n; };
    const _cerrar = cerrarHoja;
    cerrarHoja = function (opc) {
      if (hojaAbierta) {
        const t = hojaAbierta.nodo.querySelector('[data-titulo]');
        const causa = (opc && opc.desdeHistoria) ? 'atrás' : causaCierre || 'acción';
        registrar('hoja-cierra', causa); if (t) sesion.eventos[sesion.eventos.length - 1].hoja = t.textContent;
      }
      causaCierre = '';
      return _cerrar.apply(this, arguments);
    };
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && hojaAbierta && !panelAbierto) causaCierre = 'esc'; }, true);

    // Toques: con nombre si son controles, "muertos" si caen sobre algo que no responde
    const CONTROL = 'button, a[href], input, label, summary, textarea, select';
    document.addEventListener('click', e => {
      if (e.target.closest('#estudio')) return;
      if (e.target.closest('[data-velo]')) { causaCierre = 'fuera'; registrar('toque', 'fuera de la hoja'); return; }
      const c = e.target.closest(CONTROL);
      if (c) {
        if (c.matches('[data-a="cerrar"]')) causaCierre = 'x';
        const nombre = (c.getAttribute('aria-label') || c.textContent || c.dataset.a || c.tagName).replace(/\s+/g, ' ').trim();
        registrar('toque', nombre + (c.getAttribute('aria-disabled') === 'true' ? ' (desactivado)' : ''));
        return;
      }
      if (!e.target.closest('#app, #hojas')) return;
      const fila = e.target.closest('.prod:not(.prod-agotado) .p-txt');   // nombre o descripción: abre el producto
      if (fila) { registrar('toque', 'descripción de ' + fila.querySelector('.p-abrir').textContent); return; }
      const el = e.target, txt = (el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 60);
      registrar('toque-muerto', (el.className && typeof el.className === 'string' ? '.' + el.className.split(' ')[0] + ' ' : el.tagName.toLowerCase() + ' ') + txt);
    }, true);
    document.addEventListener('change', e => {
      const i = e.target; if (!i.name || i.closest('#estudio')) return;
      const h = hojaAbierta && hojaAbierta.nodo.querySelector('[data-titulo]');
      if (['pres', 'opt', 'extra', 'medio'].indexOf(i.name) > -1) registrar('opcion', (h ? h.textContent + ': ' : '') + i.value + (i.type === 'checkbox' ? (i.checked ? ' (sí)' : ' (no)') : ''));
    }, true);
    let tBusqueda = 0;
    document.addEventListener('input', e => {
      if (e.target.id === 'q') { clearTimeout(tBusqueda); const v = e.target.value; tBusqueda = setTimeout(() => registrar('busqueda', v), 700); }
    }, true);
    deshacerEl.addEventListener('click', e => { if (e.target.closest('[data-a="deshacer"]')) registrar('deshacer-usado', ''); }, true);
    // Mensajes de error que aparecen en pantalla (campos, pago, hojas)
    const vistos = new WeakMap();
    new MutationObserver(() => {
      document.querySelectorAll('#app [role="alert"], #hojas [role="alert"]').forEach(el => {
        const t = el.textContent.trim();
        if (t && !el.hidden && vistos.get(el) !== t) { vistos.set(el, t); registrar('error', t); }
        if (!t) vistos.delete(el);
      });
    }).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['hidden'] });
    let tCarrito = 0;
    onChange(w => {
      if (w === 'cart') { clearTimeout(tCarrito); tCarrito = setTimeout(() => registrar('pedido-cambia', cartCount() + ' productos, ' + bs(cartTotal())), 300); }
      if (w === 'orders') { const p = misPedidos[misPedidos.length - 1]; if (p) registrar('pedido-estado', p.order.id + ': ' + (p.cancelado ? 'cancelado' : TITULO_ETAPA[orderStage(p.order)])); }
    });
    avanceAutomatico = false;      // el moderador decide cuándo avanza el pedido

    /* ---- Panel del moderador ---- */
    const raiz = document.createElement('div');
    raiz.id = 'estudio';
    raiz.innerHTML = '<button type="button" class="es-pestana" data-e="abrir" aria-label="Abrir el panel del estudio" aria-expanded="false">Estudio</button>' +
      '<section class="es-panel" role="dialog" aria-modal="true" aria-labelledby="es-t" hidden><div class="es-caja"></div></section>';
    document.body.appendChild(raiz);
    const panel = raiz.querySelector('.es-panel'), caja = raiz.querySelector('.es-caja'), pestana = raiz.querySelector('.es-pestana');
    let panelAbierto = false, pestanaPanel = 'tareas', inertPrevio = null, reloj = 0, focoPrevio = null;

    function abrirPanel() {
      if (panelAbierto) return;
      panelAbierto = true; focoPrevio = document.activeElement;
      const t = tareaActual();
      if (t.id && t.estado === 'en curso' && finTentativo == null) finTentativo = ahora();
      inertPrevio = { app: app.inert, hojas: hojas.inert };
      app.inert = true; hojas.inert = true;
      panel.hidden = false; pestana.setAttribute('aria-expanded', 'true');
      pintarPanel();
      reloj = setInterval(() => { const r = caja.querySelector('#es-reloj'); if (r) r.textContent = mmss(tiempoTarea()); actualizarCriterio(); }, 1000);
      const h = caja.querySelector('#es-t'); h.setAttribute('tabindex', '-1'); h.focus();
    }
    function cerrarPanel() {
      if (!panelAbierto) return;
      panelAbierto = false; clearInterval(reloj);
      panel.hidden = true; pestana.setAttribute('aria-expanded', 'false');
      app.inert = inertPrevio.app; hojas.inert = inertPrevio.hojas;
      const t = tareaActual(); if (t.id && t.estado === 'en curso') finTentativo = null;   // sigue la tarea
      if (focoPrevio && document.contains(focoPrevio)) focoPrevio.focus(); else pestana.focus();
    }
    const mmss = ms => { const s = Math.max(0, Math.round(ms / 1000)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
    const tiempoTarea = () => { const t = tareaActual(); if (!t.id || t.inicio == null) return 0; return (t.fin != null ? t.fin : (finTentativo != null ? finTentativo : ahora())) - t.inicio; };
    const susPuntaje = () => sesion.sus.some(v => v == null) ? null : sesion.sus.reduce((s, v, i) => s + (i % 2 === 0 ? v - 1 : 5 - v), 0) * 2.5;

    function htmlTareas() {
      const t = tareaActual(), def = indice > -1 ? TAREAS[indice] : null;
      if (t.id && t.estado === 'en curso') {
        return '<div class="es-actual"><p class="es-num">' + t.id + ' · ' + esc(t.titulo) + '</p>' +
          '<p class="es-guion">“' + esc(def.guion) + '”</p>' +
          '<p class="es-dato">Tiempo: <b id="es-reloj">' + mmss(tiempoTarea()) + '</b> · Criterio: <b id="es-crit">' + (def.criterio() ? 'cumplido' : 'aún no') + '</b></p>' +
          '<p class="es-ayuda">¿Cómo terminó la tarea?</p><div class="es-fila">' +
          RESULTADOS.map(r => '<button type="button" class="es-btn" data-e="resultado" data-v="' + r[0] + '">' + r[1] + '</button>').join('') + '</div>' +
          '<button type="button" class="es-link" data-e="seguir">Volver a la app, la tarea sigue</button></div>';
      }
      if (t.id && t.estado === 'evaluando') {
        return '<div class="es-actual"><p class="es-num">' + t.id + ' · ' + esc(t.titulo) + ' · ' + mmss(t.duracionMs) + '</p>' +
          '<fieldset class="es-seq"><legend>Pregúntale: “¿Qué tan fácil o difícil fue? Del 1, muy difícil, al 7, muy fácil.”</legend><div class="es-fila">' +
          [1, 2, 3, 4, 5, 6, 7].map(n => '<label class="es-op"><input type="radio" name="seq" value="' + n + '"' + (t.seq === n ? ' checked' : '') + '><span>' + n + '</span></label>').join('') + '</div></fieldset>' +
          '<label class="es-et" for="es-notas">Notas de lo que observaste</label><textarea id="es-notas" rows="3" placeholder="Dónde dudó, qué dijo, qué esperaba encontrar">' + esc(t.notas) + '</textarea>' +
          '<button type="button" class="es-btn es-principal" data-e="guardar-tarea">Guardar y seguir</button></div>';
      }
      const sig = sesion.tareas.findIndex(x => x.estado === 'pendiente');
      return (sig > -1 ? '<button type="button" class="es-btn es-principal" data-e="empezar" data-i="' + sig + '">Empezar ' + sesion.tareas[sig].id + ': ' + esc(sesion.tareas[sig].titulo) + '</button>'
        : '<p class="es-ayuda">Terminaste las tareas. Sigue con el cuestionario.</p>') +
        '<ol class="es-lista">' + sesion.tareas.map((x, i) => '<li><button type="button" class="es-item" data-e="empezar" data-i="' + i + '"><span>' + x.id + ' ' + esc(x.titulo) + '</span><span class="es-estado">' +
          (x.estado === 'hecha' ? RESULTADOS.find(r => r[0] === x.resultado)[1] + ' · ' + mmss(x.duracionMs) + (x.seq ? ' · ' + x.seq + '/7' : '') : 'Pendiente') + '</span></button></li>').join('') + '</ol>';
    }
    function htmlCuestionario() {
      const p = susPuntaje();
      return '<p class="es-ayuda">Léele cada frase. Responde del 1 (muy en desacuerdo) al 5 (muy de acuerdo).</p>' +
        SUS.map((f, i) => '<fieldset class="es-sus"><legend>' + (i + 1) + '. ' + esc(f) + '</legend><div class="es-fila">' +
          [1, 2, 3, 4, 5].map(n => '<label class="es-op"><input type="radio" name="sus' + i + '" value="' + n + '"' + (sesion.sus[i] === n ? ' checked' : '') + '><span>' + n + '</span></label>').join('') + '</div></fieldset>').join('') +
        '<p class="es-dato">Puntaje SUS: <b id="es-sus">' + (p == null ? 'faltan respuestas' : p.toFixed(1)) + '</b></p>' +
        '<label class="es-et" for="es-com">Comentarios finales del participante</label><textarea id="es-com" rows="3" placeholder="Qué le gustó, qué cambiaría">' + esc(sesion.comentarios) + '</textarea>';
    }
    function htmlHerramientas() {
      return '<label class="es-check"><input type="checkbox" id="es-auto"' + (avanceAutomatico ? ' checked' : '') + '> Avance automático del pedido</label>' +
        '<button type="button" class="es-btn" data-e="avanzar">Avanzar el pedido un paso</button>' +
        '<p class="es-dato">' + sesion.eventos.length + ' eventos registrados · ' + (exportado ? 'todo descargado' : 'hay datos sin descargar') + '</p>' +
        '<div class="es-fila"><button type="button" class="es-btn es-principal" data-e="json">Descargar resultados (JSON)</button><button type="button" class="es-btn" data-e="csv">Descargar tabla (CSV)</button></div>' +
        '<button type="button" class="es-btn es-peligro" data-e="nueva">Nueva sesión para otro participante</button>' +
        '<p class="es-ayuda">Sin datos personales: solo el código del participante. Nada se guarda en el teléfono; descarga antes de empezar otra sesión.</p>';
    }
    function pintarPanel() {
      const pestanas = [['tareas', 'Tareas'], ['cuestionario', 'Cuestionario'], ['herramientas', 'Herramientas']];
      caja.innerHTML = '<div class="es-cab"><h2 id="es-t">Estudio de usabilidad</h2><button type="button" class="es-x" data-e="cerrar" aria-label="Cerrar el panel">' + ic('cerrar') + '</button></div>' +
        '<label class="es-et" for="es-part">Código del participante</label><input id="es-part" class="es-campo" autocomplete="off" placeholder="P01" maxlength="8" value="' + esc(sesion.participante) + '">' +
        '<div class="es-tabs" role="tablist">' + pestanas.map(p => '<button type="button" role="tab" class="es-tab" data-e="tab" data-v="' + p[0] + '" aria-selected="' + (pestanaPanel === p[0]) + '">' + p[1] + '</button>').join('') + '</div>' +
        '<div class="es-cuerpo" role="tabpanel">' + (pestanaPanel === 'tareas' ? htmlTareas() : pestanaPanel === 'cuestionario' ? htmlCuestionario() : htmlHerramientas()) + '</div>';
    }
    function actualizarCriterio() { const c = caja.querySelector('#es-crit'); if (c && indice > -1) c.textContent = TAREAS[indice].criterio() ? 'cumplido' : 'aún no'; }

    raiz.addEventListener('click', e => {
      const b = e.target.closest('[data-e]'); if (!b) return;
      const a = b.dataset.e, t = tareaActual();
      if (a === 'abrir') return panelAbierto ? cerrarPanel() : abrirPanel();
      if (a === 'cerrar' || a === 'seguir') return cerrarPanel();
      if (a === 'tab') { pestanaPanel = b.dataset.v; return pintarPanel(); }
      if (a === 'empezar') {
        if (t.id && t.estado !== 'hecha') return;   // termina la actual antes
        indice = +b.dataset.i;
        const n = sesion.tareas[indice];
        Object.assign(n, { estado: 'en curso', inicio: ahora(), fin: null, duracionMs: null, resultado: null, criterioCumplido: null });
        finTentativo = null; registrar('tarea-empieza', n.id); registrar('vista-inicial', vistaActual);
        return cerrarPanel();
      }
      if (a === 'resultado') {
        t.fin = finTentativo != null ? finTentativo : ahora(); t.duracionMs = t.fin - t.inicio;
        t.resultado = b.dataset.v; t.criterioCumplido = TAREAS[indice].criterio(); t.estado = 'evaluando';
        registrar('tarea-termina', t.id + ': ' + t.resultado);
        return pintarPanel();
      }
      if (a === 'guardar-tarea') { t.estado = 'hecha'; exportado = false; indice = -1; finTentativo = null; return pintarPanel(); }
      if (a === 'avanzar') { const p = misPedidos.filter(x => !x.cancelado && !x.order.deliveredAt).slice(-1)[0]; if (p) avanzarPedido(p); return pintarPanel(); }
      if (a === 'json') return descargar('json');
      if (a === 'csv') return descargar('csv');
      if (a === 'nueva') {
        if (!exportado && !confirm('Hay datos sin descargar. ¿Empezar otra sesión igual?')) return;
        exportado = true;
        const u = new URL(location.href); u.hash = 'inicio'; location.replace(u.href); location.reload();
      }
    });
    raiz.addEventListener('change', e => {
      const i = e.target, t = tareaActual();
      if (i.name === 'seq') t.seq = +i.value;
      if (/^sus\d$/.test(i.name)) { sesion.sus[+i.name.slice(3)] = +i.value; const s = caja.querySelector('#es-sus'); const p = susPuntaje(); s.textContent = p == null ? 'faltan respuestas' : p.toFixed(1); }
      if (i.id === 'es-auto') avanceAutomatico = i.checked;
      exportado = false;
    });
    raiz.addEventListener('input', e => {
      const i = e.target, t = tareaActual();
      if (i.id === 'es-part') sesion.participante = i.value.trim().toUpperCase();
      if (i.id === 'es-notas') t.notas = i.value;
      if (i.id === 'es-com') sesion.comentarios = i.value;
      exportado = false;
    });
    // El panel tiene su propio Esc y su trampa de foco
    raiz.addEventListener('keydown', e => {
      if (!panelAbierto) return;
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); cerrarPanel(); return; }
      if (e.key !== 'Tab') return;
      const f = [...panel.querySelectorAll('button, input, textarea')].filter(x => x.offsetParent !== null);
      const primero = f[0], ultimo = f[f.length - 1];
      if (e.shiftKey && document.activeElement === primero) { e.preventDefault(); ultimo.focus(); }
      else if (!e.shiftKey && document.activeElement === ultimo) { e.preventDefault(); primero.focus(); }
    });

    /* ---- Exportación ---- */
    function datos() { sesion.fin = new Date().toISOString(); sesion.puntajeSus = susPuntaje(); return sesion; }
    const csvCelda = v => { const s = v == null ? '' : String(v); return /[",;\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
    function csv() {
      const cab = ['participante', 'tarea', 'titulo', 'resultado', 'duracion_s', 'seq', 'criterio_cumplido', 'toques', 'toques_muertos', 'atras', 'errores', 'deshacer', 'hojas_canceladas', 'notas'];
      const filas = sesion.tareas.map(t => [sesion.participante, t.id, t.titulo, t.resultado, t.duracionMs == null ? '' : (t.duracionMs / 1000).toFixed(1), t.seq, t.criterioCumplido,
        t.metricas.toques, t.metricas.toquesMuertos, t.metricas.atras, t.metricas.errores, t.metricas.deshacer, t.metricas.hojasCanceladas, t.notas]);
      filas.push([sesion.participante, 'SUS', 'Puntaje SUS', '', '', '', '', '', '', '', '', '', '', susPuntaje() == null ? '' : susPuntaje()]);
      return '﻿' + [cab].concat(filas).map(f => f.map(csvCelda).join(',')).join('\r\n');
    }
    function descargar(tipo) {
      const cod = sesion.participante || 'SIN-CODIGO';
      const sello = new Date().toISOString().slice(0, 16).replace(/[-:T]/g, '');
      const cont = tipo === 'json' ? JSON.stringify(datos(), null, 1) : csv();
      const blob = new Blob([cont], { type: tipo === 'json' ? 'application/json' : 'text/csv;charset=utf-8' });
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'estudio-' + cod + '-' + sello + '.' + tipo;
      document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
      if (tipo === 'json') exportado = true;
      pintarPanel();
    }
    addEventListener('beforeunload', e => { if (!exportado && sesion.eventos.length > 2) { e.preventDefault(); e.returnValue = ''; } });

    // Acceso para las pruebas automáticas (solo en modo estudio)
    window.estudioDatos = () => JSON.parse(JSON.stringify(datos()));
    window.estudioCsv = csv;
    sellar();
    registrar('sesion-empieza', innerWidth + 'x' + innerHeight);
  })();
