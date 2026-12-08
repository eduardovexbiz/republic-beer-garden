// tools/auditoria-vistas.js · Se ejecuta DENTRO de la página con tools/captura.mjs --jsfile.
// Recorre todas las pantallas y revisa: scroll horizontal, doble scroll, texto bajo 13 px, objetivos táctiles bajo 44 px,
// controles sin nombre, campos sin etiqueta, ids repetidos, raya larga, exclamaciones y la barra tapando el último producto.
// Uso: node tools/captura.mjs "<url>?mesa=12&dia=2#carta" tools/capturas/F5/_a.png --w 390 --jsfile tools/auditoria-vistas.js
const w = ms => new Promise(r => setTimeout(r, ms));
const q = s => document.querySelector(s);
const tecla = k => document.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true }));
// Espera a que el elemento exista (las hojas y pantallas tardan distinto según el equipo)
const esperar = async sel => { for (let i = 0; i < 60; i++) { const e = q(sel); if (e) return e; await w(50); } throw new Error('No apareció: ' + sel); };
const c = async (sel, ms = 300) => { (await esperar(sel)).click(); await w(ms); };
const hallazgos = [];
const nota = (vista, tipo, detalle) => hallazgos.push(vista + ' | ' + tipo + ' | ' + detalle);

function visible(el) {
  const r = el.getBoundingClientRect(), cs = getComputedStyle(el);
  return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' && !el.closest('[hidden]') && !el.closest('[inert]');
}
const nombreAccesible = el => (el.getAttribute('aria-label') || el.getAttribute('aria-labelledby') || el.textContent || el.title || '').trim();

function revisar(vista) {
  const W = innerWidth;
  if (document.documentElement.scrollWidth > W) nota(vista, 'scroll horizontal', document.documentElement.scrollWidth + ' > ' + W);
  // Doble scroll: contenedores internos que desplazan en vertical (salvo la hoja, que es un diálogo)
  document.querySelectorAll('*').forEach(el => {
    const cs = getComputedStyle(el);
    if (['auto', 'scroll'].includes(cs.overflowY) && el.scrollHeight > el.clientHeight + 1 && !el.closest('.hoja') && el !== document.documentElement && el !== document.body)
      nota(vista, 'doble scroll', el.className || el.tagName);
  });
  // Texto bajo 13 px
  const visto = new Set();
  const it = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n; (n = it.nextNode());) {
    if (!n.textContent.trim()) continue;
    const el = n.parentElement; if (!el || !visible(el) || ['SCRIPT', 'STYLE'].includes(el.tagName) || el.closest('.sr-only')) continue;
    const fs = parseFloat(getComputedStyle(el).fontSize);
    if (fs < 13 && !visto.has(el)) { visto.add(el); nota(vista, 'texto < 13 px', fs + 'px: ' + n.textContent.trim().slice(0, 40)); }
  }
  // Objetivos táctiles
  document.querySelectorAll('button, a[href], summary, input:not([type=radio]):not([type=checkbox]), textarea, .opc-c, .extra-c, .medio-c').forEach(el => {
    if (!visible(el)) return;
    const r = el.getBoundingClientRect();
    if (el.classList.contains('demo-avanzar')) return;
    if (r.height < 43.5 || r.width < 43.5) nota(vista, 'objetivo < 44 px', Math.round(r.width) + 'x' + Math.round(r.height) + ' ' + (nombreAccesible(el).slice(0, 30) || el.className));
  });
  // Nombres y etiquetas
  document.querySelectorAll('button, a[href], summary').forEach(el => { if (visible(el) && !nombreAccesible(el)) nota(vista, 'control sin nombre', el.className || el.tagName); });
  document.querySelectorAll('input, textarea').forEach(el => {
    const conEtiqueta = el.getAttribute('aria-label') || (el.id && document.querySelector('label[for="' + el.id + '"]')) || el.closest('label');
    if (el.type !== 'hidden' && !conEtiqueta) nota(vista, 'campo sin etiqueta', el.name || el.id);
  });
  document.querySelectorAll('img').forEach(i => { if (!i.hasAttribute('alt')) nota(vista, 'img sin alt', ''); });
  const ids = {}; document.querySelectorAll('[id]').forEach(e => { ids[e.id] = (ids[e.id] || 0) + 1; });
  Object.keys(ids).filter(k => ids[k] > 1).forEach(k => nota(vista, 'id repetido', k));
  // Reglas de texto
  const t = document.body.innerText;
  if (t.indexOf('—') > -1) nota(vista, 'raya larga', 'hay un em dash');
  if (/!/.test(t)) nota(vista, 'exclamación', (t.match(/.{0,25}!.{0,10}/) || [''])[0]);
}
async function ir(hash, antes) { location.hash = hash; await w(250); if (antes) await antes(); revisar(hash || 'inicio'); }

// 1. Bienvenida y mesa
await ir('inicio');
await ir('mesa');
location.hash = 'carta'; await w(300);
// 2. Carta (con y sin pedido)
revisar('carta');
// La barra no debe tapar el último producto: agrega algo y baja hasta el final
await c('[data-a=agregar][data-id=hamburguesas-bacon-burger]', 200);
scrollTo(0, document.documentElement.scrollHeight); await w(250);
const filas = [...document.querySelectorAll('.prod:not([hidden])')], ultima = filas[filas.length - 1], barra = q('#barra');
if (ultima && barra && ultima.getBoundingClientRect().bottom > barra.getBoundingClientRect().top + 1) nota('carta', 'la barra tapa el último producto', '');
revisar('carta (con pedido, al final)');
scrollTo(0, 0);
// 3. Hojas
await c('.prod[data-id=cerveza-polarcita] .p-abrir', 300); revisar('hoja de producto');
await c('#hoja-ok', 300); revisar('hoja de edad');
await c('[data-a=edad-si]', 300);
// 4. Pedido, pago, seguimiento, comprobante
await c('[data-a=ver-pedido]', 300); revisar('pedido');
await c('.lp [data-a=editar]', 300); revisar('hoja de edición');
await c('.hoja [data-a=cerrar]', 400);
await c('[data-a=pagar]', 300); revisar('pago');
await c('.rif summary', 200); revisar('pago (RIF abierto)');
await c('#pg-pagar', 300); revisar('hoja de Pago móvil');
await c('[data-a=pm-listo]', 300); revisar('pago procesando');
await w(1800); revisar('seguimiento');
await c('[data-a=cancelar-pedido]', 300); revisar('confirmar cancelación');
await c('[data-a=conf-no]', 400);
await c('[data-a=comprobante]', 300); revisar('comprobante');
await c('[data-a=volver]', 400);
await c('.pie-seg [data-a=ronda]', 400);
await c('[data-a=pagar]', 300); await c('input[value=debito]', 0); await c('#pg-pagar', 2000);
revisar('seguimiento con dos pedidos');
await c('.volver[data-a=volver]', 400); revisar('carta con pedido en curso');
await c('[data-a=mis-pedidos]', 400); revisar('mis pedidos');
await c('[data-a=mp-filtro][data-v=cancelados]', 200); revisar('mis pedidos filtrados');
await c('.volver[data-a=volver]', 400);
await c('#favoritos .tarjeta-abrir', 900); revisar('vista del producto con foto');
tecla('Escape'); await w(400);
await c('[data-a=cambiar-mesa]', 300); revisar('cambiar de mesa con pedidos');
return hallazgos.length ? hallazgos.join('\n') : 'Sin hallazgos';
