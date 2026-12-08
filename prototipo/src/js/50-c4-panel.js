  /* =====================================================================
     CAPÍTULO 4 · PANEL DEL DUEÑO
     Base ilustrativa (rotulada "Datos ilustrativos") + lo que ocurre en la demo.
     ===================================================================== */
  const adPanel = $('#panel-c4');
  const ADM = {
    hours: [60, 90, 140, 210, 320, 410, 480, 430, 300, 210, 120, 60],      // US$ por hora, 4 pm → 3 am
    labels: ['4 pm', '5 pm', '6 pm', '7 pm', '8 pm', '9 pm', '10 pm', '11 pm', '12 am', '1 am', '2 am', '3 am'],
    orders: 96,
    prepMs: 11 * MIN + 20000,
    deliverMs: 3 * MIN + 10000,
    stations: { Cocina: 48, Parrilla: 17, Pizzas: 21, Barra: 71 },
    products: [['Polarcita', 41], ['Bacon Burger', 33], ['Pizza Margarita', 24], ['Tabla Snacks', 19], ['Davidson Burger', 16],
      ['Heineken', 14], ['Parrilla Mixta', 12], ['Cheese Burger', 11], ['Corona', 9]]
  };
  ADM.total = ADM.hours.reduce((a, b) => a + b, 0);
  /* Ventas por mesa: reparto ilustrativo que suma lo mismo que las horas */
  ADM.tables = (() => {
    let seed = 7771;
    const rnd = () => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296;
    const zw = [1, 1.35, 0.8], raw = [];
    for (let n = 1; n <= CONFIG.tables; n++) raw.push((0.35 + rnd()) * zw[zoneOf(n) - 1]);
    const sum = raw.reduce((a, b) => a + b, 0);
    const v = raw.map(x => Math.round(x / sum * ADM.total));
    v[v.length - 1] += ADM.total - v.reduce((a, b) => a + b, 0);
    return v;
  })();
  const RAMP = ['#33291A', '#5A4616', '#7E5F10', '#E0A810', '#FFC81E'];
  const RAMP_INK = ['#EDE6D8', '#EDE6D8', '#EDE6D8', '#2A140C', '#2A140C'];
  const usdBig = n => '$' + String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const usd0 = n => {
    const v = r2(n), t = Number.isInteger(v) ? String(v) : v.toFixed(2), p = t.split('.');
    return '$' + p[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',') + (p[1] ? '.' + p[1] : '');
  };

  function adData() {
    const demo = store.orders.filter(o => !o.seed);
    const demoSales = r2(demo.reduce((t, o) => t + o.total, 0));
    const hours = ADM.hours.slice();
    const tables = ADM.tables.slice(), mineAt = new Set();
    const prod = new Map(ADM.products);
    const stn = Object.assign({}, ADM.stations);
    let prepSum = 0, prepN = 0, delSum = 0, delN = 0;
    demo.forEach(o => {
      tables[o.table - 1] = r2(tables[o.table - 1] + o.total);
      mineAt.add(o.table);
      Object.keys(o.st).forEach(k => {
        stn[k] = (stn[k] || 0) + 1;
        o.st[k].lines.forEach(l => { if (l.prod) prod.set(l.prod, (prod.get(l.prod) || 0) + l.qty); });
      });
      if (o.readyAt) { prepSum += o.readyAt - o.createdAt; prepN++; }
      if (o.deliveredAt) { delSum += o.deliveredAt - o.readyAt; delN++; }
    });
    const total = r2(ADM.total + demoSales), orders = ADM.orders + demo.length;
    return {
      demo: demo, demoSales: demoSales, hours: hours, tables: tables, mineAt: mineAt,
      total: total, orders: orders, avg: total / orders,
      prepMs: (ADM.prepMs * ADM.orders + prepSum) / (ADM.orders + prepN),
      deliverMs: (ADM.deliverMs * ADM.orders + delSum) / (ADM.orders + delN),
      top: Array.from(prod.entries()).sort((a, b) => b[1] - a[1]).slice(0, 5),
      stn: stn
    };
  }

  /* ---- Piezas ---- */
  function adTiles(d) {
    const n = d.demo.length;
    const T = [
      ['Pedidos', String(d.orders), n ? n + (n === 1 ? ' es de la demo' : ' son de la demo') : 'En la noche'],
      ['Ticket promedio', fmtUsd(d.avg, true), 'Por pedido'],
      ['Preparación', clock(d.prepMs) + '<small>min</small>', 'Del pedido a «listo»'],
      ['Entrega a la mesa', clock(d.deliverMs) + '<small>min</small>', 'De «listo» a la mesa']
    ];
    $('#ad-tiles').innerHTML = T.map(t => '<div class="tile"><span class="tile-k">' + t[0] + '</span><b class="tile-v">' + t[1] + '</b><span class="tile-s">' + t[2] + '</span></div>').join('');
  }

  function adChart(d) {
    const vals = d.hours.concat([d.demoSales]);
    const max = Math.max.apply(null, vals), top = Math.max(100, Math.ceil(max / 100) * 100);
    const peak = d.hours.indexOf(Math.max.apply(null, d.hours));
    let grid = '';
    for (let v = 0; v <= top; v += 100) grid += '<div class="hc-gl" style="bottom:' + (v / top * 100) + '%"><span>' + v + '</span></div>';
    const cols = vals.map((v, i) => {
      const isDemo = i === ADM.labels.length, am = i >= 8 && !isDemo;
      const name = isDemo ? 'Tu demo' : ADM.labels[i];
      const share = d.total ? Math.round(v / d.total * 100) : 0;
      const read = name + ': ' + usd0(v) + (isDemo ? ' en pedidos de la demo' : ', ' + share + ' % de la noche');
      const label = (i === peak || (isDemo && v > 0)) ? '<span class="hc-val">' + usd0(v) + '</span>' : '';
      return '<button class="hc-col' + (am ? ' am' : '') + (isDemo ? ' demo' : '') + '" type="button" data-r="' + esc(read) + '" aria-label="' + esc(read) + '">' +
        '<i class="hc-bar" style="height:' + (v / top * 100).toFixed(2) + '%">' + label + '</i></button>';
    }).join('');
    const xs = ADM.labels.map(l => '<span class="hc-xl" aria-hidden="true">' + l + '</span>').join('') + '<span class="hc-xl demo" aria-hidden="true">Demo</span>';
    $('#hc').innerHTML = '<div class="hc-plot">' + grid + '<div class="hc-cols">' + cols + '</div></div><div class="hc-x">' + xs + '</div>';
    $('#hc-read').textContent = 'Hora pico: ' + ADM.labels[peak] + ', ' + usd0(d.hours[peak]) + '. Toca o pasa el cursor sobre una barra para ver el detalle.';
    $('#hc-tbl').innerHTML = twin('Ventas por hora', ['Hora', 'Ventas'], ADM.labels.map((l, i) => [l, usd0(d.hours[i])]).concat([['Tu demo', usd0(d.demoSales)]]));
  }

  function adHeat(d) {
    const max = Math.max.apply(null, d.tables);
    const per = CONFIG.tables / 3;
    let html = '', best = 0;
    for (let z = 1; z <= 3; z++) {
      let cells = '', sum = 0;
      for (let n = (z - 1) * per + 1; n <= z * per; n++) {
        const v = d.tables[n - 1];
        if (v > d.tables[best]) best = n - 1;
        sum += v;
        const idx = Math.min(4, Math.floor(v / max * 5));
        const mine = d.mineAt.has(n);
        const share = d.total ? Math.round(v / d.total * 100) : 0;
        const read = 'Mesa ' + n + ', zona ' + z + ': ' + usd0(v) + ', ' + share + ' % de la noche' + (mine ? '. Tiene pedidos de la demo' : '');
        cells += '<button class="hm' + (mine ? ' mine' : '') + '" type="button" style="background:' + RAMP[idx] + ';color:' + RAMP_INK[idx] + '" data-r="' + esc(read) + '" aria-label="' + esc(read) + '"><b>' + n + '</b><span>$' + Math.round(v) + '</span></button>';
      }
      html += '<div class="ht-z"><h4>Zona ' + z + '<span>' + usd0(sum) + '</span></h4><div class="ht-g">' + cells + '</div></div>';
    }
    $('#ht').innerHTML = html;
    $('#ht-read').textContent = 'La mesa que más vendió: Mesa ' + (best + 1) + ', ' + usd0(d.tables[best]) + '. Toca una mesa para ver su detalle.' + (d.mineAt.size ? ' El punto marca las mesas con pedidos de la demo.' : '');
    $('#ht-tbl').innerHTML = twin('Ventas por mesa', ['Mesa', 'Zona', 'Ventas'], d.tables.map((v, i) => ['Mesa ' + (i + 1), 'Zona ' + zoneOf(i + 1), usd0(v)]));
  }

  function bars(rows) {
    const max = Math.max.apply(null, rows.map(r => r[1])) || 1;
    return '<ol class="bars">' + rows.map((r, i) => {
      const w = (r[1] / max * 82).toFixed(1);
      return '<li><span class="bn">' + esc(r[0]) + '</span><span class="bt"><i class="' + (i === 0 ? 'lead' : '') + '" style="width:' + w + '%"></i><b style="left:calc(' + w + '% + 8px)">' + r[1] + '</b></span></li>';
    }).join('') + '</ol>';
  }

  function adLive(d) {
    if (!d.demo.length) {
      $('#lv').innerHTML = '<p class="lv-empty">Todavía no hay pedidos de la demo. Haz uno en <button class="link" type="button" data-go="c2">Menú</button> o crea uno de prueba en <button class="link" type="button" data-go="c3">Cocina y barra</button>.</p>';
      return;
    }
    $('#lv').innerHTML = '<ul class="lv">' + d.demo.slice().reverse().slice(0, 6).map(o => {
      const stage = orderStage(o);
      const prep = o.readyAt ? clock(o.readyAt - o.createdAt) : 'en curso';
      const ent = o.deliveredAt ? clock(o.deliveredAt - o.readyAt) : (o.readyAt ? 'en curso' : 'pendiente');
      return '<li><div class="lv-t"><b>Mesa ' + o.table + (o.mine ? ' · Tu pedido' : ' · De prueba') + '</b><span>' + usd0(o.total) + '</span></div>' +
        '<span class="lv-s"><em>' + STAGES[stage] + '</em>. Preparación ' + prep + ' · Entrega ' + ent + '</span></li>';
    }).join('') + '</ul>';
  }

  function twin(cap, heads, rows) {
    return '<table class="tbl-view"><caption class="sr-only">' + esc(cap) + '</caption><thead><tr>' + heads.map(h => '<th scope="col">' + h + '</th>').join('') + '</tr></thead><tbody>' +
      rows.map(r => '<tr>' + r.map((c, i) => (i === 0 ? '<th scope="row">' + esc(c) + '</th>' : '<td>' + esc(c) + '</td>')).join('') + '</tr>').join('') + '</tbody></table>';
  }

  function adRender() {
    const d = adData();
    $('#ad-big').textContent = usdBig(d.total);
    $('#ad-bs').textContent = fmtBs(d.total * store.rate) + ' a tasa ' + store.rate;
    const ri = $('#ad-rate');
    if (document.activeElement !== ri) ri.value = String(store.rate);
    adTiles(d); adChart(d); adHeat(d); adLive(d);
    $('#tp').innerHTML = bars(d.top);
    $('#tp-tbl').innerHTML = twin('Productos más pedidos', ['Producto', 'Veces'], d.top.map(r => [r[0], String(r[1])]));
    const stRows = STATIONS.map(k => [k, d.stn[k] || 0]).sort((a, b) => b[1] - a[1]);
    $('#sn').innerHTML = bars(stRows);
  }

  /* ---- Interacción ---- */
  const readOn = (root, out) => e => {
    const t = e.target.closest('[data-r]');
    if (t && root.contains(t)) $(out).textContent = t.dataset.r;
  };
  ['#hc', '#ht'].forEach(sel => {
    const root = $(sel), out = sel === '#hc' ? '#hc-read' : '#ht-read', fn = readOn(root, out);
    ['mouseover', 'focusin', 'click'].forEach(ev => root.addEventListener(ev, fn));
  });
  /* En el teléfono las barras son angostas: deslizar el dedo sobre el gráfico muestra la lectura de la barra más cercana */
  $('#hc').addEventListener('pointermove', e => {
    if (e.pointerType !== 'touch') return;
    let best = null, gap = Infinity;
    $$('#hc .hc-col').forEach(c => {
      const r = c.getBoundingClientRect();
      const d = e.clientX < r.left ? r.left - e.clientX : (e.clientX > r.right ? e.clientX - r.right : 0);
      if (d < gap) { gap = d; best = c; }
    });
    if (best) $('#hc-read').textContent = best.dataset.r;
  });
  adPanel.addEventListener('click', e => {
    const tw = e.target.closest('[data-twin]');
    if (tw) {
      const box = document.getElementById(tw.dataset.twin), open = box.hidden;
      box.hidden = !open;
      tw.setAttribute('aria-expanded', String(open));
      tw.textContent = open ? 'Ocultar tabla' : 'Ver tabla';
      return;
    }
    const g = e.target.closest('[data-go]');
    if (g) select(g.dataset.go);
  });
  $('#ad-rate').addEventListener('input', e => {
    const n = Number(String(e.target.value).replace(',', '.'));
    if (isFinite(n) && n > 0 && n < 1000000) { store.rate = n; emit('rate'); }
  });

  const adView = lazyView('panel-c4', 'c4', adRender);
  onChange(what => { if (what === 'orders' || what === 'rate') adView(); });

