// tools/prueba-estudio.js · Simula una sesión completa del modo estudio (moderador + participante).
// Se ejecuta DENTRO de la página: node tools/captura.mjs "<url>?mesa=12&dia=2&estudio=1#inicio" _e.png --jsfile tools/prueba-estudio.js --wait 0
// Devuelve el JSON exportado y una lista de comprobaciones. Los datos son de una prueba automática, no de personas.
const w = ms => new Promise(r => setTimeout(r, ms));
const q = s => document.querySelector(s);
const qa = s => [...document.querySelectorAll(s)];
const clic = async (sel, ms = 250) => { const e = typeof sel === 'string' ? q(sel) : sel; if (!e) throw new Error('No existe: ' + sel); e.click(); await w(ms); };
const escribir = (sel, v) => { const i = q(sel); i.value = v; i.dispatchEvent(new Event('input', { bubbles: true })); };
const chk = [];
const ok = (c, n, d) => chk.push((c ? 'OK    ' : 'FALLA ') + n + (c || d === undefined ? '' : '  -> ' + d));
const panel = async () => { await clic('.es-pestana', 150); };
const empezar = async () => { await panel(); await clic('#estudio [data-e="empezar"]', 250); };
const terminar = async (res, seq, nota) => {
  await panel();
  const crit = q('#es-crit').textContent;
  await clic('#estudio [data-e="resultado"][data-v="' + res + '"]', 100);
  await clic('#estudio input[name="seq"][value="' + seq + '"]', 30);
  if (nota) escribir('#es-notas', nota);
  await clic('#estudio [data-e="guardar-tarea"]', 100);
  await clic('#estudio [data-e="cerrar"]', 150);
  return crit;
};
const crit = {};
try {
  ok(!!q('.es-pestana'), 'E0 la pestaña del estudio existe');
  await panel(); escribir('#es-part', 'p99'); await clic('#estudio [data-e="cerrar"]', 100);
  q('[data-a="carta"]').click(); await w(350);

  // T1 precio de una cerveza sola (toca la descripción primero: toque muerto)
  await empezar();
  await clic('.prod[data-id="cerveza-polarcita"] .p-ref', 80);
  await clic('.prod[data-id="cerveza-polarcita"] .p-abrir', 300); await clic('input[name="pres"][value="Unidad"]', 80);
  q('[data-velo]').click(); await w(400);
  crit.T1 = await terminar('logro', 7);
  // T2 hamburguesa con extra
  await empezar();
  await clic('.prod[data-id="hamburguesas-bacon-burger"] .p-abrir', 300); await clic('input[name="extra"]', 50); await clic('#hoja-ok', 400);
  crit.T2 = await terminar('logro', 6);
  // T3 tobo con nota (pide la edad)
  await empezar();
  await clic('.prod[data-id="cerveza-polarcita"] .p-abrir', 300); await clic('input[name="pres"][value="Tobo de 10"]', 50);
  escribir('#nota-t', 'con vasos para 4'); await clic('#hoja-ok', 300); await clic('[data-a="edad-si"]', 400);
  crit.T3 = await terminar('logro', 6);
  // T4 corregir la nota (primero se equivoca y usa atrás)
  await empezar();
  await clic('[data-a="ver-pedido"]', 350); history.back(); await w(450); await clic('[data-a="ver-pedido"]', 350);
  const lp = qa('.lp').find(l => /Polarcita/.test(l.textContent));
  await clic(lp.querySelector('[data-a="editar"]'), 300); escribir('#nota-t', 'con vasos para 6'); await clic('#hoja-ok', 400);
  crit.T4 = await terminar('ayuda', 4, 'Buscó el lápiz junto al nombre, no vio "Editar" al principio.');
  // T5 quitar y recuperar
  await empezar();
  const lb = qa('.lp').find(l => /Bacon/.test(l.textContent));
  await clic(lb.querySelector('[data-a="menos"]'), 250); await clic('#deshacer [data-a="deshacer"]', 300);
  crit.T5 = await terminar('logro', 7);
  // T6 pagar con factura (RIF mal escrito primero)
  await empezar();
  await clic('[data-a="pagar"]', 350); q('.rif summary').click(); await w(100);
  escribir('#razon', 'Inversiones Caroní, C.A.'); escribir('#rif', 'J1234'); await clic('#pg-pagar', 150);
  escribir('#rif', 'j123456789'); await clic('#pg-pagar', 350); await clic('[data-a="pm-listo"]', 2100);
  crit.T6 = await terminar('logro', 5);
  // T7 seguimiento y mesonero
  await empezar();
  await clic('[data-a="mesonero"]', 200);
  crit.T7 = await terminar('logro', 7);
  // T8 otra ronda
  await empezar();
  await clic('[data-a="ronda"]', 400);
  crit.T8 = await terminar('logro', 6);
  // T9 pagar con débito y cancelar
  await empezar();
  await clic('[data-a="pagar"]', 350); await clic('input[value="debito"]', 50); await clic('#pg-pagar', 2100);
  await clic('[data-a="cancelar-pedido"]', 300); await clic('[data-a="conf-si"]', 400);
  crit.T9 = await terminar('logro', 5);
  // T10 comprobante del primer pedido (no lo logra: no encuentra la lista)
  await empezar();
  await clic('[data-a="comprobante"]', 350);
  crit.T10 = await terminar('no', 2, 'Abrió el comprobante del pedido cancelado; no vio la lista de pedidos arriba.');

  // Cuestionario
  await panel(); await clic('#estudio [data-e="tab"][data-v="cuestionario"]', 100);
  const r = [5, 2, 4, 1, 4, 2, 5, 1, 4, 2];
  for (let i = 0; i < 10; i++) await clic('#estudio input[name="sus' + i + '"][value="' + r[i] + '"]', 10);
  escribir('#es-com', 'Rápido. Me costó encontrar el comprobante del primer pedido.');
  const sus = q('#es-sus').textContent;
  await clic('#estudio [data-e="cerrar"]', 100);

  const d = window.estudioDatos();
  ok(d.participante === 'P99', 'E1 código del participante en mayúsculas', d.participante);
  ok(d.tareas.every(t => t.estado === 'hecha'), 'E2 las 10 tareas quedaron registradas');
  ok(['T1', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'T8', 'T9'].every(k => crit[k] === 'cumplido'), 'E3 criterios automáticos cumplidos en T1 a T9', JSON.stringify(crit));
  ok(d.tareas.find(t => t.id === 'T1').metricas.toquesMuertos >= 1, 'E4 registra el toque muerto sobre el precio de referencia');
  ok(d.tareas.find(t => t.id === 'T1').metricas.hojasCanceladas === 1, 'E5 registra la hoja cerrada tocando fuera');
  ok(d.tareas.find(t => t.id === 'T4').metricas.atras === 1, 'E6 registra el botón atrás del teléfono (y no los retrocesos de la app)', d.tareas.find(t => t.id === 'T4').metricas.atras);
  ok(d.tareas.find(t => t.id === 'T5').metricas.deshacer === 1, 'E7 registra el uso de deshacer');
  ok(d.tareas.find(t => t.id === 'T6').metricas.errores >= 1, 'E8 registra el error del RIF');
  ok(d.puntajeSus === 85 && sus === '85.0', 'E9 puntaje SUS calculado', d.puntajeSus + ' / ' + sus);
  ok(d.tareas.every(t => t.duracionMs > 0 && t.seq), 'E10 cada tarea tiene duración y SEQ');
  ok(/^﻿participante,tarea/.test(window.estudioCsv()) && window.estudioCsv().split('\r\n').length === 12, 'E11 CSV con cabecera, 10 tareas y SUS');
  ok(!d.eventos.some(e => /12345678/.test(e.detalle) && e.tipo !== 'opcion' && e.tipo !== 'error' && e.tipo !== 'toque'), 'E12 el RIF no se copia a otros eventos');
  return JSON.stringify({ comprobaciones: chk, datos: d });
} catch (e) {
  chk.push('FALLA excepción: ' + e.message);
  return JSON.stringify({ comprobaciones: chk, datos: null });
}
