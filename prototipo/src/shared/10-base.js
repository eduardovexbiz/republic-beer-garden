    /* =====================================================================
     DATOS Y ESTADO COMPARTIDO
     El menú es el que entregó el local (ortografía menor corregida).
     Las opciones de la demo solo usan lo que dice la propia carta.
     ===================================================================== */
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const slug = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const DAYS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  const TODAY = new Date().getDay();
  const STATIONS = ['Cocina', 'Parrilla', 'Pizzas', 'Barra'];

  /* ---- Dinero ---- */
  const r2 = n => Math.round(n * 100) / 100;
  const group = s => s.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const fmtUsd = (n, full) => { n = r2(n); return '$' + ((!full && Number.isInteger(n)) ? String(n) : n.toFixed(2)); };
  const fmtBs = n => { const p = r2(n).toFixed(2).split('.'); return 'Bs. ' + group(p[0]) + ',' + p[1]; };

  /* ---- Estado ---- */
  const store = {
    rate: CONFIG.rate,        // bolívares por US$1
    cur: 'USD',               // moneda en que se muestran los precios
    table: null,              // mesa de la sesión del cliente
    cart: [],                 // { key, id, qty, variant, choice, addons, notes }
    orders: [],               // pedidos de la demo y de ejemplo
    soldOut: new Set(),       // ids de productos agotados
    seq: 100
  };
  const subs = new Set();
  const emit = what => subs.forEach(fn => fn(what));
  const onChange = fn => { subs.add(fn); };
  const money = (usd, full) => store.cur === 'USD' ? fmtUsd(usd, full) : fmtBs(usd * store.rate);

