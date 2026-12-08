// tools/pruebas-flujo.js · Pruebas de punta a punta. Se ejecuta DENTRO de la página con tools/captura.mjs --jsfile.
// Uso: node tools/captura.mjs "<url>/dist/app/index.html?mesa=12&dia=2#inicio" tools/capturas/F6/_p.png --jsfile tools/pruebas-flujo.js --wait 0
// Devuelve una línea por prueba: OK o FALLA con el detalle.
const w = ms => new Promise(r => setTimeout(r, ms));
const q = s => document.querySelector(s);
const qa = s => [...document.querySelectorAll(s)];
const res = [];
let fallas = 0;
const ok = (cond, nombre, det) => { if (!cond) fallas++; res.push((cond ? 'OK    ' : 'FALLA ') + nombre + (cond || det === undefined ? '' : '  -> ' + det)); };
const vista = () => document.body.dataset.vista;
const misPedidosCuenta = () => +(q('.ct-mis-n') ? q('.ct-mis-n').textContent : (q('.mp-filtro[data-v="todos"] span') || {}).textContent || 0);
const clic = async (sel, ms = 250) => { const e = typeof sel === 'string' ? q(sel) : sel; if (!e) throw new Error('No existe: ' + sel); e.click(); await w(ms); };
const atras = async (ms = 350) => { history.back(); await w(ms); };
const escribir = (sel, v) => { const i = q(sel); i.value = v; i.dispatchEvent(new Event('input', { bubbles: true })); };
const tecla = k => document.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true }));
const hoja = () => q('#hojas .hoja');
const aviso = () => (q('#aviso:not([hidden])') || {}).textContent || '';
const barra = () => (q('#barra:not([hidden])') ? q('#barra-n').textContent + ' ' + q('#barra-m').textContent : 'oculta');
const lineas = () => qa('.lp').map(l => l.querySelector('.lp-nombre').textContent + '|' + (l.querySelector('.lp-det') || { textContent: '' }).textContent + '|' + l.querySelector('output').textContent);

try {
  /* A. Bienvenida */
  ok(vista() === 'inicio' && q('.bv-mesa-n').textContent === '12', 'A1 bienvenida con mesa 12');

  /* B. Cambiar mesa: volver sin cambiar, cambiar con ceros, volver a 12 */
  await clic('[data-a="cambiar-mesa"]');
  ok(vista() === 'mesa' && !!q('[data-a="volver"]'), 'B1 cambiar mesa ofrece volver sin cambiar');
  ok(q('#mesa-n').value === '12', 'B2 el campo trae la mesa actual');
  escribir('#mesa-n', '3a'); ok(q('#mesa-n').value === '3', 'B3 el campo solo acepta dígitos', q('#mesa-n').value);
  await clic('[data-a="volver"]', 400);
  ok(vista() === 'inicio' && q('.bv-mesa-n').textContent === '12', 'B4 volver sin cambiar deja la mesa 12', vista());
  await clic('[data-a="cambiar-mesa"]');
  ok(q('#mesa-n').value === '12', 'B5 lo escrito y no confirmado no queda pegado', q('#mesa-n').value);
  escribir('#mesa-n', '45'); q('.pm-form').requestSubmit(); await w(150);
  ok(vista() === 'mesa' && /1 al 30/.test(q('#mesa-err').textContent), 'B6 mesa inexistente muestra error y no sale');
  escribir('#mesa-n', '07'); q('.pm-form').requestSubmit(); await w(450);
  ok(vista() === 'inicio' && q('.bv-mesa-n').textContent === '7' && /mesa=7/.test(location.search), 'B7 "07" cambia a la mesa 7 y vuelve a la bienvenida', vista() + ' ' + location.search);
  ok(/mesa 7/.test(aviso()), 'B8 avisa el cambio de mesa', aviso());
  await clic('[data-a="cambiar-mesa"]'); escribir('#mesa-n', '12'); q('.pm-form').requestSubmit(); await w(450);
  ok(q('.bv-mesa-n').textContent === '12', 'B9 de vuelta a la mesa 12');

  /* C. Carta, hoja con borrador, botón atrás, edad */
  await clic('[data-a="carta"]', 350);
  ok(vista() === 'carta' && barra() === 'oculta', 'C1 carta sin pedido: barra oculta');
  await clic('[data-a="agregar"][data-id="hamburguesas-bacon-burger"]');
  ok(/1 producto/.test(barra()), 'C2 agregar en un toque', barra());
  await clic('.prod[data-id="cerveza-polarcita"] .p-abrir', 300);
  ok(!!hoja() && q('#app').inert, 'C3 la hoja abre y el fondo queda inerte');
  await clic('input[name="pres"][value="Unidad"]', 50);
  escribir('#nota-t', 'sin vaso'); await clic('.hoja [data-a="mas"]', 30); await clic('.hoja [data-a="mas"]', 30);
  ok(/Bs 3\.531,60/.test(q('#hoja-ok').textContent), 'C4 total de la hoja: 3 unidades', q('#hoja-ok').textContent);
  await atras();
  ok(!hoja() && vista() === 'carta' && location.hash === '#carta', 'C5 atrás del teléfono cierra la hoja y deja la carta', vista() + ' ' + location.hash);
  await clic('.prod[data-id="cerveza-polarcita"] .p-abrir', 300);
  ok(q('input[name="pres"][value="Unidad"]').checked && q('#nota-t').value === 'sin vaso' && q('#cant-n').textContent === '3', 'C6 la hoja recupera lo elegido (borrador)');
  tecla('Escape'); await w(350);
  ok(!hoja() && vista() === 'carta', 'C7 Esc cierra la hoja');
  ok(document.activeElement && document.activeElement.classList.contains('p-abrir'), 'C8 el foco vuelve al botón que abrió la hoja', document.activeElement && document.activeElement.className);
  await clic('.prod[data-id="cerveza-polarcita"] .p-abrir', 300);
  await clic('#hoja-ok', 300);
  ok(!!q('[role="alertdialog"] #edad-t'), 'C9 pide confirmar edad la primera vez');
  await atras();
  ok(!hoja() && vista() === 'carta' && /1 producto/.test(barra()), 'C10 atrás en la confirmación de edad: no agrega nada', barra());
  await clic('.prod[data-id="cerveza-polarcita"] .p-abrir', 300);
  ok(q('input[name="pres"][value="Unidad"]').checked, 'C11 el borrador sigue tras cancelar la edad');
  await clic('#hoja-ok', 300); await clic('[data-a="edad-si"]', 400);
  ok(!hoja() && /4 productos/.test(barra()), 'C12 confirmar edad agrega 3 unidades', barra());
  ok(location.hash === '#carta' && vista() === 'carta', 'C13 sin entradas de historial sobrantes tras la edad', location.hash);
  await clic('.prod[data-id="cerveza-heineken"] .p-abrir', 300); await clic('#hoja-ok', 300);
  ok(!q('[role="alertdialog"]') && /5 productos/.test(barra()), 'C14 la edad no se vuelve a preguntar en esta mesa', barra());
  await clic('.prod[data-id="cerveza-polarcita"] .p-abrir', 300);
  ok(q('input[name="pres"][value="Tobo de 10"]').checked && q('#nota-t').value === '', 'C15 tras agregar, la hoja vuelve a empezar limpia');
  await clic('.hoja [data-a="cerrar"]', 350);

  /* D. Búsqueda y posición de la carta se conservan */
  await clic('[data-a="buscar"]', 100); escribir('#q', 'heine'); await w(100);
  ok(q('#q-res').textContent === '1 resultado', 'D1 búsqueda filtra', q('#q-res').textContent);
  await clic('[data-a="ver-pedido"]', 350);
  ok(vista() === 'pedido', 'D2 ver pedido');
  await clic('.enlace-accion[data-a="volver"]', 400);
  ok(vista() === 'carta' && !q('#ct-buscar').hidden && q('#q').value === 'heine', 'D3 al volver, la búsqueda sigue abierta con lo escrito');
  q('#q').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await w(100);
  ok(q('#ct-buscar').hidden && q('#q').value === '' && document.activeElement === q('[data-a="buscar"]'), 'D4 Esc cierra la búsqueda y devuelve el foco');
  scrollTo(0, 2400); await w(150);
  await clic('[data-a="ver-pedido"]', 350); await atras(450);
  ok(vista() === 'carta' && Math.abs(scrollY - 2400) < 40, 'D5 atrás desde el pedido vuelve al mismo punto de la carta', scrollY);

  /* E. Tu pedido: editar, cancelar edición, quitar con deshacer, tope */
  await clic('[data-a="ver-pedido"]', 350);
  const antes = lineas();
  ok(antes.length === 3, 'E1 tres líneas en el pedido', antes.join(' / '));
  await clic(qa('.lp')[1].querySelector('[data-a="editar"]'), 300);
  ok(!!hoja() && q('input[name="pres"][value="Unidad"]').checked && q('#nota-t').value === 'sin vaso' && q('#cant-n').textContent === '3', 'E2 editar abre la hoja con lo de esa línea');
  await clic('input[name="pres"][value="Tobo de 10"]', 50); await atras();
  ok(!hoja() && lineas().join() === antes.join(), 'E3 atrás en la edición no cambia nada');
  await clic(qa('.lp')[1].querySelector('[data-a="editar"]'), 300);
  await clic('input[name="pres"][value="Tobo de 10"]', 50); await clic('.hoja [data-a="menos"]', 30); await clic('.hoja [data-a="menos"]', 30);
  escribir('#nota-t', 'con vasos para 4'); await clic('#hoja-ok', 400);
  const tras = lineas();
  ok(tras.length === 3 && /Tobo de 10\. Nota: con vasos para 4\|1$/.test(tras[1]), 'E4 guardar cambia la línea en su lugar', tras.join(' / '));
  ok(document.activeElement && document.activeElement.dataset.a === 'editar', 'E5 el foco vuelve a "Editar" de esa línea', document.activeElement && document.activeElement.dataset.a);
  await clic(qa('.lp')[2].querySelector('[data-a="editar"]'), 300); await clic('.hoja [data-a="quitar"]', 350);
  ok(lineas().length === 2 && !q('#deshacer').hidden && /Heineken/.test(q('#deshacer').textContent), 'E6 quitar desde la hoja ofrece deshacer');
  await clic('#deshacer [data-a="deshacer"]', 300);
  ok(lineas().length === 3 && /Heineken/.test(lineas()[2]), 'E7 deshacer devuelve la línea a su lugar', lineas().join(' / '));
  const menosHeine = qa('.lp')[2].querySelector('[data-a="menos"]');
  ok(document.activeElement === menosHeine, 'E8 tras deshacer, el foco va a la línea recuperada');
  for (let i = 0; i < 99; i++) { const b = qa('.lp')[0].querySelector('[data-a="mas"]'); b.click(); }
  await w(100);
  ok(qa('.lp')[0].querySelector('output').textContent === '99' && qa('.lp')[0].querySelector('[data-a="mas"]').getAttribute('aria-disabled') === 'true', 'E9 tope de 99 por línea');
  await clic(qa('.lp')[0].querySelector('[data-a="editar"]'), 300);
  for (let i = 0; i < 98; i++) q('.hoja [data-a="menos"]').click();
  await clic('#hoja-ok', 400);
  ok(qa('.lp')[0].querySelector('output').textContent === '1', 'E10 bajar la cantidad desde la edición');
  ok(qa('.lp')[2].querySelector('output').textContent === '1', 'E11a Heineken tiene 1'); await clic(qa('.lp')[2].querySelector('[data-a="menos"]'), 150);
  ok(lineas().length === 2 && /Quitaste Heineken/.test(q('#deshacer').textContent), 'E11 bajar a 0 quita la línea con deshacer', lineas().join(' / '));
  ok(/Bs 20\.394,99/.test(q('.d-total-v').textContent), 'E12 total igual a la referencia', q('.d-total-v').textContent);

  /* F. Pagar: datos que se conservan, Pago móvil, cancelar en curso, salir en curso */
  await clic('[data-a="pagar"]', 350);
  ok(vista() === 'pago' && q('input[value="movil"]').checked, 'F1 pagar con Pago móvil por defecto');
  await clic('input[value="debito"]', 50);
  q('.rif summary').click(); await w(100); escribir('#razon', '  María   Pérez '); escribir('#rif', 'v12.345.678');
  await clic('[data-a="volver"]', 400);
  ok(vista() === 'pedido', 'F2 volver a tu pedido');
  await clic('[data-a="pagar"]', 350);
  ok(q('input[value="debito"]').checked && q('.rif').open && q('#rif').value === 'v12.345.678' && q('#razon').value === '  María   Pérez ', 'F3 al regresar, medio, nombre y RIF siguen como los dejó');
  q('#razon').dispatchEvent(new Event('blur')); await w(30);
  ok(q('#razon').value === 'María Pérez', 'F3b el nombre se limpia de espacios al salir del campo', q('#razon').value);
  q('#rif').dispatchEvent(new Event('blur')); await w(30);
  ok(q('#rif').value === 'V-12345678', 'F4 el RIF se normaliza al salir del campo', q('#rif').value);
  escribir('#rif', 'J1234'); await clic('#pg-pagar', 100);
  ok(vista() === 'pago' && /Revisa el RIF/.test(q('#rif-err').textContent) && document.activeElement === q('#rif'), 'F5 RIF inválido: error y foco en el campo');
  escribir('#rif', 'j-12345678-9'); escribir('#razon', ''); await clic('#pg-pagar', 100);
  ok(vista() === 'pago' && !hoja() && /razón social/.test(q('#razon-err').textContent) && document.activeElement === q('#razon') && q('#razon').getAttribute('aria-invalid') === 'true', 'F5b RIF sin nombre: pide el nombre y no cobra');
  escribir('#razon', 'Inversiones Caroní, C.A.');
  await clic('input[value="movil"]', 50); await clic('#pg-pagar', 350);
  ok(!!hoja() && /Pago móvil/.test(q('#pm-t').textContent) && /20\.394,99/.test(q('#pm-t').textContent), 'F6 Pago móvil muestra los datos del local y el monto');
  await clic('.hoja .btn-secundario[data-a="cerrar"]', 350);
  ok(!hoja() && q('#pg-pagar').getAttribute('aria-busy') !== 'true', 'F7 cancelar en los datos de Pago móvil no cobra');
  await clic('#pg-pagar', 350); await clic('[data-a="pm-listo"]', 350);
  ok(q('#pg-pagar').textContent === 'Procesando pago' && !q('#pg-cancelar').hidden, 'F8 procesando con opción de cancelar');
  await clic('#pg-cancelar', 200);
  ok(q('#pg-pagar').textContent.startsWith('Pagar Bs') && /No se cobró nada/.test(aviso()), 'F9 cancelar el pago en curso', aviso());
  await w(1700);
  ok(vista() === 'pago', 'F10 el pago cancelado no se completa solo', vista());
  await clic('#pg-pagar', 350); await clic('[data-a="pm-listo"]', 350); await atras(450);
  ok(vista() === 'pedido' && /saliste de la pantalla/.test(aviso()) && lineas().length === 2, 'F11 salir mientras procesa cancela el pago y conserva el pedido', vista() + ' / ' + aviso());
  await w(1700);
  ok(vista() === 'pedido', 'F12 el pago abandonado no aparece después');
  await clic('[data-a="pagar"]', 350); await clic('#pg-pagar', 350); await clic('[data-a="pm-listo"]', 2000);
  ok(vista() === 'seguimiento' && q('.sg-n').textContent === '101', 'F13 pago completo lleva al seguimiento del pedido 101', vista());

  /* G. Seguimiento: cancelar con confirmación */
  ok(!!q('[data-a="cancelar-pedido"]'), 'G1 se puede cancelar mientras no empiezan');
  await clic('[data-a="cancelar-pedido"]', 300);
  ok(!!q('[role="alertdialog"] #conf-t') && /101/.test(q('#conf-t').textContent), 'G2 cancelar pide confirmación');
  await clic('[data-a="conf-no"]', 350);
  ok(!hoja() && q('#sg-t').textContent === 'Recibido', 'G3 "Mantener el pedido" no cambia nada');
  await clic('[data-a="cancelar-pedido"]', 300); await clic('[data-a="conf-si"]', 350);
  ok(q('#sg-t').textContent === 'Pedido cancelado' && !q('.pasos') && !q('[data-a="cancelar-pedido"]'), 'G4 pedido cancelado');
  await clic('[data-a="comprobante"]', 350);
  ok(/Pedido cancelado a las/.test(q('.papel').textContent) && /J-12345678-9/.test(q('.papel').textContent) && /Factura a\s*Inversiones Caroní, C\.A\./.test(q('.rec-datos').textContent), 'G5 el comprobante dice que se canceló y trae nombre y RIF');
  await clic('[data-a="volver"]', 400);
  ok(vista() === 'seguimiento', 'G6 volver al seguimiento');

  /* H. Segundo pedido: varios pedidos, aviso en la carta, otra ronda */
  await clic('.pie-seg [data-a="volver"]', 400);
  ok(vista() === 'carta' && !q('.ct-activo'), 'H1 sin aviso de pedido activo (el 101 se canceló)');
  await clic('.prod[data-id="cerveza-polarcita"] .p-abrir', 300); await clic('#hoja-ok', 350);
  await clic('[data-a="ver-pedido"]', 350); await clic('[data-a="pagar"]', 350);
  ok(!q('input[value="efectivo"]') && qa('input[name="medio"]').length === 3, 'H1b no se ofrece efectivo en bolívares');
  await clic('input[value="debito"]', 50); await clic('#pg-pagar', 2000);
  ok(vista() === 'seguimiento' && q('.sg-n').textContent === '102', 'H2 pedido 102 con tarjeta de débito');
  ok(/Pagas Bs 10\.791,00 con tarjeta de débito/.test(q('.sg-sub').textContent), 'H3 con débito no dice "Pagado"', q('.sg-sub').textContent);
  ok(qa('.sg-chip').length === 2, 'H4 lista de pedidos de la mesa');
  await clic('[data-a="demo-avanzar"]', 100);
  ok(!q('[data-a="cancelar-pedido"]'), 'H5 cuando empiezan, ya no se puede cancelar');
  await clic('[data-a="ronda"]', 400);
  ok(vista() === 'pedido' && /Polarcita\|Tobo de 10\|1/.test(lineas()[0]), 'H6 otra ronda repite la bebida', lineas().join(' / '));
  await clic('[data-a="volver"]', 400);
  ok(vista() === 'carta' && /Pedido 102/.test((q('.ct-activo') || {}).textContent || ''), 'H7 la carta muestra el pedido en curso');
  await clic('.ct-activo', 400);
  ok(vista() === 'seguimiento' && q('.sg-n').textContent === '102', 'H8 desde la carta se vuelve al seguimiento');
  await clic('.sg-chip[data-pedido="101"]', 300);
  ok(q('.sg-n').textContent === '101' && q('#sg-t').textContent === 'Pedido cancelado', 'H9 cambiar entre pedidos');
  await clic('.sg-chip[data-pedido="102"]', 300);

  /* I. Agotado mientras se paga */
  await clic('.volver[data-a="volver"]', 400); await clic('[data-a="ver-pedido"]', 350); await clic('[data-a="pagar"]', 350);
  document.dispatchEvent(new CustomEvent('demo:agotar', { detail: 'cerveza-polarcita' })); await w(400);
  ok(vista() === 'pedido' && /se acaba de agotar/.test(aviso()) && q('[data-a="pagar"]').getAttribute('aria-disabled') === 'true', 'I1 se agota en Pagar: vuelve al pedido con el motivo', vista() + ' / ' + aviso());
  await clic('.lp [data-a="menos"]', 300);
  ok(/Tu pedido está vacío/.test(q('.ped-vacio').textContent) && /102/.test(q('.ped-seg').textContent), 'I2 vacío con enlace al pedido en curso');

  /* J. Mesonero sin repetir */
  await clic('[data-a="volver"]', 400); await clic('[data-a="mesonero"]', 100); await clic('[data-a="mesonero"]', 100);
  ok(/Ya le avisamos/.test(aviso()), 'J1 el segundo aviso al mesonero no se repite', aviso());

  /* K. Otra mesa, otra confirmación de edad */
  await clic('[data-a="cambiar-mesa"]', 300);
  ok(/102 ya va a la mesa 12/.test(q('.pm-notas').textContent), 'K1 al cambiar de mesa avisa del pedido en curso', (q('.pm-notas') || {}).textContent);
  escribir('#mesa-n', '5'); q('.pm-form').requestSubmit(); await w(450);
  ok(vista() === 'carta' && /Mesa5/.test(q('.ct-mesa').textContent.replace(/\s/g, '')), 'K2 vuelve a la carta con la mesa nueva', vista());
  await clic('.prod[data-id="cerveza-heineken"] .p-abrir', 300); await clic('#hoja-ok', 300);
  ok(!!q('#edad-t'), 'K3 en otra mesa vuelve a pedir la edad');
  await clic('[data-a="edad-no"]', 2200);
  ok(!hoja() && vista() === 'carta' && q('.pestana[data-cat="bebidas"]').getAttribute('aria-current') === 'true' && !/Heineken/.test(barra()), 'K4 "Ver bebidas sin alcohol" no agrega y lleva a Bebidas', [!!hoja(), vista(), (q('.pestana[aria-current]')||{}).textContent, Math.round(scrollY), Math.round((document.getElementById('bebidas')||{getBoundingClientRect:()=>({top:0})}).getBoundingClientRect().top)].join(' '));
  /* L. Iteración visual: favoritos, ofertas, foto de referencia, Mis pedidos, tasa */
  await clic('.volver[data-a="volver"]', 0).catch(() => {});
  location.hash = 'carta'; await w(400);
  ok(qa('#favoritos .tarjeta').length === 6 && /Nunca falla/.test(q('#favoritos').textContent), 'L1 Favoritos de la casa con 6 tarjetas');
  const c4 = q('#ofertas .tarjeta[data-id="combos-combo-4"]');
  ok(c4 && /Ahorras Bs 9.594,18/.test(c4.textContent), 'L2 ahorro del Combo 4 calculado con la carta (US$ 27,78 contra 18)', c4 && c4.textContent);
  ok(/Ahorras Bs 9.594,18/.test(q('.prod[data-id="combos-combo-4"]').textContent), 'L3 el ahorro también aparece en la fila del combo');
  await clic('#favoritos .tarjeta-abrir', 900);
  ok(!!q('.hoja-media .hoja-img') && /Foto de referencia/.test(q('.hoja-media').textContent) && q('#hoja-t').textContent === 'Bacon Burger', 'L4 la vista del producto trae foto de referencia');
  tecla('Escape'); await w(400);
  ok(/Tasa BCV (de hoy|del \d\d\/\d\d\/\d{4})/.test(q('.ct-tasa').textContent), 'L5 la tasa dice su fecha si no es de hoy', q('.ct-tasa').textContent);
  await clic('[data-a="mis-pedidos"]', 400);
  ok(vista() === 'pedidos' && qa('.mp-item').length === misPedidosCuenta(), 'L6 Mis pedidos lista los pedidos de la visita', qa('.mp-item').length);
  await clic('[data-a="mp-filtro"][data-v="cancelados"]', 200);
  ok(qa('.mp-item').length === 1 && /Cancelado/.test(q('.mp-item').textContent) && document.activeElement.dataset.v === 'cancelados', 'L7 filtro de cancelados');
  await clic('[data-a="mp-comprobante"]', 400);
  ok(vista() === 'comprobante' && /Pedido cancelado/.test(q('.papel').textContent), 'L8 el comprobante abre el pedido elegido');
} catch (e) {
  fallas++; res.push('FALLA excepción: ' + e.message + ' (vista ' + vista() + ')');
}
return res.join('\n') + '\n\n' + (fallas ? fallas + ' prueba(s) fallaron.' : 'Todas las pruebas pasaron (' + res.length + ').');
