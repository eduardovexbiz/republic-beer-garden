(function () {
  'use strict';
  const $ = s => document.querySelector(s);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const sesiones = new Map();   // clave: participante + inicio

  /* ---- Números en español ---- */
  const dec = (n, d = 1) => n == null || isNaN(n) ? 'sin datos' : n.toFixed(d).replace('.', ',');
  const pct = (a, b) => b ? Math.round(100 * a / b) : null;
  const pctTxt = v => v == null ? 'sin datos' : v + ' %';
  const mediana = xs => { const v = xs.filter(x => x != null).sort((a, b) => a - b); if (!v.length) return null; const m = Math.floor(v.length / 2); return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2; };
  const media = xs => { const v = xs.filter(x => x != null); return v.length ? v.reduce((s, x) => s + x, 0) / v.length : null; };
  const mmss = ms => { if (ms == null) return 'sin datos'; const s = Math.round(ms / 1000); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  const RES = { logro: 'Lo logró solo', ayuda: 'Con ayuda', no: 'No lo logró' };
  function gradoSus(p) {
    if (p == null) return 'incompleto';
    if (p >= 80.3) return 'excelente';
    if (p >= 68) return 'sobre el promedio';
    if (p >= 51) return 'bajo el promedio';
    return 'malo';
  }

  /* ---- Carga de archivos ---- */
  const estado = $('#carga-estado');
  function valida(d) {
    return d && typeof d === 'object' && d.version === 1 && Array.isArray(d.tareas) && Array.isArray(d.eventos) && Array.isArray(d.sus);
  }
  async function cargar(archivos) {
    let nuevas = 0, repetidas = 0;
    const malos = [];
    for (const f of archivos) {
      try {
        const d = JSON.parse(await f.text());
        if (!valida(d)) { malos.push(f.name); continue; }
        const clave = (d.participante || 'SIN-CODIGO') + '|' + d.inicio;
        if (sesiones.has(clave)) repetidas++; else { sesiones.set(clave, d); nuevas++; }
      } catch (e) { malos.push(f.name); }
    }
    const partes = [];
    if (nuevas) partes.push(nuevas === 1 ? 'Se cargó 1 sesión.' : 'Se cargaron ' + nuevas + ' sesiones.');
    if (repetidas) partes.push(repetidas === 1 ? '1 ya estaba cargada.' : repetidas + ' ya estaban cargadas.');
    if (malos.length) partes.push('No se pudo leer: ' + malos.join(', ') + '. Deben ser archivos JSON del panel del estudio.');
    estado.textContent = partes.join(' ');
    estado.classList.toggle('error', malos.length > 0 && !nuevas);
    pintar();
  }
  $('#archivos').addEventListener('change', e => { cargar([...e.target.files]); e.target.value = ''; });
  const zona = $('#zona');
  ['dragenter', 'dragover'].forEach(t => zona.addEventListener(t, e => { e.preventDefault(); zona.classList.add('encima'); }));
  ['dragleave', 'drop'].forEach(t => zona.addEventListener(t, e => { e.preventDefault(); zona.classList.remove('encima'); }));
  zona.addEventListener('drop', e => cargar([...e.dataTransfer.files].filter(f => /\.json$/i.test(f.name) || f.type === 'application/json')));
  $('#sesiones').addEventListener('click', e => {
    const b = e.target.closest('[data-quitar]'); if (!b) return;
    sesiones.delete(b.dataset.quitar); estado.textContent = 'Quitaste una sesión.'; pintar();
    const otro = $('#sesiones button') || $('#archivos'); otro.focus();
  });
  $('#vaciar').addEventListener('click', () => { sesiones.clear(); estado.textContent = 'Quitaste todas las sesiones.'; pintar(); $('#archivos').focus(); });
  $('#imprimir').addEventListener('click', () => window.print());

  /* ---- Cálculos ---- */
  function porTarea(lista) {
    const ids = [];
    lista.forEach(s => s.tareas.forEach(t => { if (!ids.some(x => x.id === t.id)) ids.push({ id: t.id, titulo: t.titulo }); }));
    return ids.map(({ id, titulo }) => {
      const ts = lista.map(s => s.tareas.find(t => t.id === id)).filter(t => t && t.resultado);
      const n = ts.length, cuenta = r => ts.filter(t => t.resultado === r).length;
      const m = k => media(ts.map(t => t.metricas ? t.metricas[k] : null));
      const logro = pct(cuenta('logro'), n), seq = media(ts.map(t => t.seq));
      return { id, titulo, n, logro, ayuda: pct(cuenta('ayuda'), n), no: pct(cuenta('no'), n),
        tiempo: mediana(ts.map(t => t.duracionMs)), seq, criterio: pct(ts.filter(t => t.criterioCumplido).length, n),
        muertos: m('toquesMuertos'), atras: m('atras'), errores: m('errores'), hojas: m('hojasCanceladas'),
        revisar: n > 0 && ((logro != null && logro < 80) || (seq != null && seq < 5.5)) };
    });
  }
  function susDe(s) {
    if (typeof s.puntajeSus === 'number') return s.puntajeSus;
    if (s.sus.some(v => v == null)) return null;
    return s.sus.reduce((a, v, i) => a + (i % 2 === 0 ? v - 1 : 5 - v), 0) * 2.5;
  }
  function ranking(lista, filtro, clave) {
    const c = new Map();
    lista.forEach(s => s.eventos.filter(filtro).forEach(e => { const k = clave(e); if (k) c.set(k, (c.get(k) || 0) + 1); }));
    return [...c.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10);
  }
  const olRanking = (sel, filas, vacio) => {
    $(sel).innerHTML = filas.length ? filas.map(([k, n]) => '<li>' + esc(k) + ' <b>· ' + n + '</b></li>').join('') : '<li class="vacio">' + vacio + '</li>';
  };

  /* ---- Informe ---- */
  function pintar() {
    const lista = [...sesiones.values()];
    $('#sesiones').innerHTML = [...sesiones.entries()].map(([k, s]) =>
      '<li>' + esc(s.participante || 'Sin código') + ' · ' + esc(isNaN(new Date(s.inicio)) ? 'fecha desconocida' : new Date(s.inicio).toLocaleString('es-VE', { dateStyle: 'short', timeStyle: 'short' })) +
      '<button type="button" data-quitar="' + esc(k) + '" aria-label="Quitar la sesión de ' + esc(s.participante || 'sin código') + '">×</button></li>').join('');
    $('#informe').hidden = lista.length === 0;
    if (!lista.length) return;

    const tareas = porTarea(lista);
    const susVals = lista.map(susDe).filter(v => v != null);
    const intentos = tareas.reduce((a, t) => a + t.n, 0);
    const logrosTotales = lista.reduce((a, s) => a + s.tareas.filter(t => t.resultado === 'logro').length, 0);
    const mSus = media(susVals);
    $('#resumen').innerHTML =
      '<dl class="an-tarjeta"><dt>Participantes</dt><dd>' + lista.length + '</dd></dl>' +
      '<dl class="an-tarjeta"><dt>Tareas logradas sin ayuda</dt><dd>' + pctTxt(pct(logrosTotales, intentos)) + '</dd><p>' + logrosTotales + ' de ' + intentos + ' intentos</p></dl>' +
      '<dl class="an-tarjeta"><dt>SUS promedio</dt><dd>' + (mSus == null ? 'sin datos' : dec(mSus)) + '</dd><p>' + (mSus == null ? '' : gradoSus(mSus) + (susVals.length > 1 ? ' · de ' + dec(Math.min.apply(null, susVals)) + ' a ' + dec(Math.max.apply(null, susVals)) : '')) + '</p></dl>' +
      '<dl class="an-tarjeta"><dt>Tareas para revisar</dt><dd>' + tareas.filter(t => t.revisar).length + '</dd><p>' + (tareas.filter(t => t.revisar).map(t => t.id).join(', ') || 'ninguna') + '</p></dl>';
    $('#aviso-muestra').textContent = lista.length < 5
      ? 'Con ' + (lista.length === 1 ? '1 participante' : lista.length + ' participantes') + ', los porcentajes son orientativos: sirven para encontrar problemas, no para medir con precisión. Lo recomendado es de 5 a 8 por ronda.'
      : '';

    $('#tabla-tareas').innerHTML = '<caption class="sr-only">Resultados por tarea</caption><thead><tr><th scope="col">Tarea</th><th scope="col">Resultado</th><th scope="col">Tiempo (mediana)</th><th scope="col">Facilidad (SEQ de 7)</th><th scope="col">Criterio cumplido</th><th scope="col">Toques muertos</th><th scope="col">Atrás</th><th scope="col">Errores</th><th scope="col">Hojas sin completar</th></tr></thead><tbody>' +
      tareas.map(t => '<tr><th scope="row">' + esc(t.id) + ' · ' + esc(t.titulo) + (t.revisar ? '<br><span class="an-revisar">Revisar</span>' : '') + '</th>' +
        '<td>' + (t.n ? pctTxt(t.logro) + ' solo · ' + pctTxt(t.ayuda) + ' con ayuda · ' + pctTxt(t.no) + ' no' +
          '<div class="an-barra" aria-hidden="true"><span class="b-logro" style="width:' + (t.logro || 0) + '%"></span><span class="b-ayuda" style="width:' + (t.ayuda || 0) + '%"></span><span class="b-no" style="width:' + (t.no || 0) + '%"></span></div>' : 'sin datos') + '</td>' +
        '<td>' + mmss(t.tiempo) + '</td><td>' + dec(t.seq) + '</td><td>' + pctTxt(t.criterio) + '</td>' +
        '<td>' + dec(t.muertos) + '</td><td>' + dec(t.atras) + '</td><td>' + dec(t.errores) + '</td><td>' + dec(t.hojas) + '</td></tr>').join('') +
      '</tbody><tfoot><tr><td colspan="9"><div class="an-leyenda"><span><i class="b-logro"></i>Lo logró solo</span><span><i class="b-ayuda"></i>Con ayuda</span><span><i class="b-no"></i>No lo logró</span><span>Métricas de fricción: promedio por participante</span></div></td></tr></tfoot>';

    $('#tabla-sus').innerHTML = '<caption class="sr-only">Puntaje SUS por participante</caption><thead><tr><th scope="col">Participante</th><th scope="col">Puntaje</th><th scope="col">Lectura</th><th scope="col">Dispositivo</th></tr></thead><tbody>' +
      lista.map(s => { const p = susDe(s); return '<tr><th scope="row">' + esc(s.participante || 'Sin código') + '</th><td>' + (p == null ? 'incompleto' : dec(p)) + '</td><td>' + gradoSus(p) + '</td><td>' +
        esc((s.dispositivo || {}).ancho + ' × ' + (s.dispositivo || {}).alto + ((s.dispositivo || {}).tactil ? ', táctil' : '')) + '</td></tr>'; }).join('') + '</tbody>';

    olRanking('#muertos', ranking(lista, e => e.tipo === 'toque-muerto', e => e.detalle.replace(/^\.[\w-]+\s*|^\w+\s/, '').trim() || e.detalle), 'Nadie tocó algo que no respondiera.');
    olRanking('#errores', ranking(lista, e => e.tipo === 'error', e => e.detalle), 'No aparecieron mensajes de error.');
    olRanking('#hojas', ranking(lista, e => e.tipo === 'hoja-cierra' && e.detalle !== 'acción', e => (e.hoja || 'Hoja') + ' (' + e.detalle + ')'), 'Todas las hojas se completaron.');
    olRanking('#atras', ranking(lista, e => e.tipo === 'atras-sistema', e => e.vista || e.detalle), 'Nadie usó el botón atrás del teléfono.');

    const notas = tareas.map(t => {
      const items = lista.map(s => { const x = s.tareas.find(y => y.id === t.id); return x && x.notas ? '<li><b>' + esc(s.participante || 'Sin código') + ':</b> ' + esc(x.notas) + '</li>' : ''; }).join('');
      return items ? '<div class="an-nota-bloque"><h3>' + esc(t.id) + ' · ' + esc(t.titulo) + '</h3><ul>' + items + '</ul></div>' : '';
    }).join('');
    const coment = lista.filter(s => s.comentarios).map(s => '<li><b>' + esc(s.participante || 'Sin código') + ':</b> ' + esc(s.comentarios) + '</li>').join('');
    $('#notas').innerHTML = (notas || '') + (coment ? '<div class="an-nota-bloque"><h3>Comentarios finales</h3><ul>' + coment + '</ul></div>' : '') ||
      '<p class="an-nota">No hay notas ni comentarios en estas sesiones.</p>';
    $('#exportar').onclick = () => exportar(tareas, lista);
  }

  function exportar(tareas, lista) {
    const celda = v => { const s = v == null ? '' : String(v); return /[",;\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
    const cab = ['tarea', 'titulo', 'participantes', 'logro_solo_pct', 'con_ayuda_pct', 'no_logro_pct', 'tiempo_mediana_s', 'seq_media', 'criterio_pct', 'toques_muertos_prom', 'atras_prom', 'errores_prom', 'hojas_sin_completar_prom', 'revisar'];
    const f = (n, d = 2) => n == null ? '' : n.toFixed(d);
    const filas = tareas.map(t => [t.id, t.titulo, t.n, t.logro, t.ayuda, t.no, t.tiempo == null ? '' : (t.tiempo / 1000).toFixed(1), f(t.seq), t.criterio, f(t.muertos), f(t.atras), f(t.errores), f(t.hojas), t.revisar ? 'si' : 'no']);
    const susVals = lista.map(susDe).filter(v => v != null);
    filas.push(['SUS', 'Promedio SUS', susVals.length, '', '', '', '', '', '', '', '', '', '', susVals.length ? f(media(susVals), 1) : '']);
    const blob = new Blob(['﻿' + [cab].concat(filas).map(r => r.map(celda).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'resumen-estudio-' + new Date().toISOString().slice(0, 10) + '.csv';
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    estado.textContent = 'Descargaste el resumen por tarea.';
  }
  pintar();
})();
</script>
</body>
</html>
