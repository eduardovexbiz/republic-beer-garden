// tools/prueba-analisis.js · Prueba la página de análisis con la sesión de ejemplo de la prueba automática.
// Antes de correrla, la línea de abajo recibe el JSON (lo inyecta tools/prueba-analisis.mjs).
const w = ms => new Promise(r => setTimeout(r, ms));
const q = s => document.querySelector(s);
const chk = [];
const ok = (c, n, d) => chk.push((c ? 'OK    ' : 'FALLA ') + n + (c || d === undefined ? '' : '  -> ' + d));
const base = window.__EJEMPLO__;
// Segunda sesión derivada solo para comprobar los cálculos con dos participantes
const otra = JSON.parse(JSON.stringify(base));
otra.participante = 'P98'; otra.inicio = '2026-11-11T00:00:00.000Z';
otra.tareas.forEach(t => { t.resultado = 'logro'; t.seq = 7; t.duracionMs = 10000; });
otra.sus = [5, 1, 5, 1, 5, 1, 5, 1, 5, 1]; otra.puntajeSus = 100;
const subir = async lista => {
  const dt = new DataTransfer();
  lista.forEach((d, i) => dt.items.add(new File([typeof d === 'string' ? d : JSON.stringify(d)], 'estudio-' + i + '.json', { type: 'application/json' })));
  const inp = q('#archivos'); inp.files = dt.files; inp.dispatchEvent(new Event('change')); await w(300);
};
ok(q('#informe').hidden, 'A1 sin sesiones no muestra el informe');
await subir(['{malo', base]);
ok(!q('#informe').hidden && /1 sesión/.test(q('#carga-estado').textContent) && /No se pudo leer/.test(q('#carga-estado').textContent), 'A2 carga válidos y avisa de los inválidos', q('#carga-estado').textContent);
await subir([base]);
ok(/ya estaba cargada/.test(q('#carga-estado').textContent) && document.querySelectorAll('#sesiones li').length === 1, 'A3 no duplica la misma sesión');
ok(/orientativos/.test(q('#aviso-muestra').textContent), 'A4 advierte la muestra chica');
const filaT10 = [...document.querySelectorAll('#tabla-tareas tbody tr')].find(r => /T10/.test(r.textContent));
ok(/Revisar/.test(filaT10.textContent) && /0 % solo/.test(filaT10.textContent), 'A5 marca para revisar la tarea no lograda', filaT10.textContent);
ok(/85,0/.test(q('#resumen').textContent), 'A6 SUS de una sesión', q('#resumen').textContent);
await subir([otra]);
ok(document.querySelectorAll('#sesiones li').length === 2, 'A7 suma una segunda sesión');
ok(/92,5/.test(q('#resumen').textContent) && /de 85,0 a 100,0/.test(q('#resumen').textContent), 'A8 SUS promedio y rango con dos sesiones', q('#resumen').textContent);
const filaT4 = [...document.querySelectorAll('#tabla-tareas tbody tr')].find(r => /T4/.test(r.textContent));
ok(/50 % solo · 50 % con ayuda · 0 % no/.test(filaT4.textContent) && /5,5/.test(filaT4.textContent), 'A9 porcentajes y SEQ medio por tarea', filaT4.textContent);
ok(q('#muertos li') && !q('#muertos .vacio'), 'A10 ranking de toques muertos con datos', q('#muertos').textContent);
ok(/RIF/.test(q('#errores').textContent), 'A11 ranking de errores incluye el del RIF', q('#errores').textContent);
ok(/Buscó el lápiz/.test(q('#notas').textContent) && /Rápido/.test(q('#notas').textContent), 'A12 notas del moderador y comentarios');
q('#sesiones [data-quitar]').click(); await w(150);
ok(document.querySelectorAll('#sesiones li').length === 1, 'A13 quitar una sesión');
q('#vaciar').click(); await w(150);
ok(q('#informe').hidden, 'A14 quitar todas oculta el informe');
return chk.join('\n') + '\n\n' + (chk.some(c => c.startsWith('FALLA')) ? 'Hay fallas.' : 'Todas las pruebas pasaron (' + chk.length + ').');
