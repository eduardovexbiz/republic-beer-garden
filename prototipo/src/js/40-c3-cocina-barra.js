  /* =====================================================================
     CAPÍTULO 3 · COCINA Y BARRA
     Mini demo de funciones. Lee y escribe en el mismo estado que el Menú.
     ===================================================================== */
  const kdPanel = $('#panel-c3');
  const kdGrid = $('#kd-grid'), kdReady = $('#kd-ready'), kdFilter = $('#kd-filter');
  const kdLive = $('#kd-live'), kdSnd = $('#kd-snd');
  const KD_ICON = { Cocina: 'burger', Parrilla: 'flame', Pizzas: 'pizza', Barra: 'mug' };
  const KD_LATE = 8;                       // minutos para marcar demora (en la demo; el local lo define)
  const KD_STATUS = { nuevo: 'Nuevo', prep: 'Preparando', listo: 'Listo' };
  const KD_SEEN = new Set();               // pedidos que ya se dibujaron (para marcar los nuevos)
  let kdStation = 'Todas', kdTimer = 0, kdFocus = null, kdSound = false, kdAudio = null, kdCount = store.orders.length;

  store.orders.forEach(o => KD_SEEN.add(o.id));   // los pedidos de ejemplo no llegan "nuevos"
  const kdDone = o => !!o.deliveredAt;

  /* Una comanda por pedido y estación; solo las que aún no se entregan */
  function kdTickets() {
    const out = [];
    store.orders.slice().sort((a, b) => a.createdAt - b.createdAt).forEach(o => {
      if (kdDone(o) || allReady(o)) return;
      STATIONS.forEach(k => { if (o.st[k]) out.push({ o: o, k: k, s: o.st[k] }); });
    });
    // las ya listas, al final
    return out.filter(t => t.s.status !== 'listo').concat(out.filter(t => t.s.status === 'listo'));
  }
  const kdReadyOrders = () => store.orders.filter(o => !kdDone(o) && allReady(o)).sort((a, b) => a.readyAt - b.readyAt);

  function ticketHtml(t) {
    const o = t.o, s = t.s, key = o.id + '|' + t.k, listo = s.status === 'listo';
    const late = !listo && Date.now() - o.createdAt >= KD_LATE * MIN;
    const pending = Object.keys(o.st).filter(k => k !== t.k && o.st[k].status !== 'listo');
    const lines = s.lines.map(l => '<li><b>' + l.qty + '×</b> ' + esc(l.text) + (l.note ? '<span class="tk-note">Nota: ' + esc(l.note) + '</span>' : '') + '</li>').join('');
    const clk = listo
      ? '<span class="tk-clk">' + clock(s.readyAt - o.createdAt) + '</span><span class="tk-wait" style="margin-top:4px">en total</span>'
      : '<span class="tk-clk" data-since="' + o.createdAt + '">' + clock(Date.now() - o.createdAt) + '</span><span class="tk-late"' + (late ? '' : ' hidden') + '>Demorado</span>';
    let act = '';
    if (s.status === 'nuevo') act = '<button class="tk-btn" type="button" data-adv="' + key + '" aria-label="Empezar el pedido de la mesa ' + o.table + ' en ' + t.k + '">Empezar</button>';
    else if (s.status === 'prep') act = '<button class="tk-btn go" type="button" data-adv="' + key + '" aria-label="Marcar listo el pedido de la mesa ' + o.table + ' en ' + t.k + '">Marcar listo</button>';
    else act = '<p class="tk-wait">Listo. ' + (pending.length ? 'Falta: ' + esc(pending.join(', ')) + '.' : '') + '</p>';
    return '<article class="tk st-' + s.status + (late ? ' late' : '') + (listo ? ' listo' : '') + (KD_SEEN.has(o.id) ? '' : ' fresh') + '" data-k="' + key + '" tabindex="-1" aria-label="Mesa ' + o.table + ', ' + t.k + ', ' + KD_STATUS[s.status] + '">' +
      '<header class="tk-h"><div><span class="tk-mesa">Mesa ' + o.table + '</span><span class="tk-meta">Zona ' + zoneOf(o.table) + ' · Pedido #' + o.id + '</span></div><div class="tk-time">' + clk + '</div></header>' +
      '<div class="tk-row"><span class="tk-stn">' + icon(KD_ICON[t.k]) + t.k + '</span><span class="pill ' + s.status + '">' + KD_STATUS[s.status] + '</span>' + (o.mine ? '<span class="pill mine">Tu pedido de la demo</span>' : '') + '</div>' +
      '<ul class="tk-lines">' + lines + '</ul>' + act + '</article>';
  }

  function readyHtml(o) {
    const st = Object.keys(o.st).join(' + ');
    return '<article class="dl' + (o.mine ? ' mine' : '') + '" data-d="' + o.id + '"><div class="dl-t"><span class="dl-mesa">Mesa ' + o.table + '</span>' +
      '<span class="dl-clk">Listo hace <span data-since="' + o.readyAt + '">' + clock(Date.now() - o.readyAt) + '</span></span></div>' +
      '<p class="dl-m">Pedido #' + o.id + (o.mine ? ' · Tu pedido de la demo' : '') + '. Todo terminó: ' + esc(st) + '.</p>' +
      '<button class="btn" type="button" data-deliver="' + o.id + '" aria-label="Entregado en la mesa ' + o.table + '">' + CHECK + 'Entregado a la mesa</button></article>';
  }

  function kdRenderFilter(all) {
    if (!kdFilter.children.length) {
      kdFilter.innerHTML = ['Todas'].concat(STATIONS).map(k =>
        '<button class="kd-chip" type="button" data-st="' + k + '" aria-pressed="false">' + (KD_ICON[k] ? icon(KD_ICON[k]) : '') + k + '<b data-c="' + k + '">0</b></button>').join('');
    }
    $$('.kd-chip', kdFilter).forEach(b => {
      const k = b.dataset.st;
      const n = all.filter(t => t.s.status !== 'listo' && (k === 'Todas' || t.k === k)).length;
      b.querySelector('b').textContent = n;
      b.setAttribute('aria-pressed', String(k === kdStation));
      b.setAttribute('aria-label', k + ': ' + n + (n === 1 ? ' comanda pendiente' : ' comandas pendientes'));
    });
  }

  function kdRender() {
    const all = kdTickets();
    const shown = kdStation === 'Todas' ? all : all.filter(t => t.k === kdStation);
    kdRenderFilter(all);

    kdGrid.innerHTML = shown.length ? shown.map(ticketHtml).join('')
      : '<p class="kd-none">' + (kdStation === 'Todas' ? 'No hay comandas pendientes. Crea un pedido de prueba o haz uno en Menú.' : 'La pantalla de ' + esc(kdStation) + ' está al día. Crea un pedido de prueba para verla trabajar.') + '</p>';
    $('#kd-grid-n').textContent = shown.filter(t => t.s.status !== 'listo').length;

    const rd = kdReadyOrders();
    kdReady.innerHTML = rd.length ? rd.map(readyHtml).join('') : '<p class="kd-none">Cuando todas las estaciones terminan un pedido, aparece aquí para llevarlo a la mesa.</p>';
    $('#kd-ready-n').textContent = rd.length;

    store.orders.forEach(o => KD_SEEN.add(o.id));

    if (kdFocus) {
      const f = kdFocus; kdFocus = null;
      const el = f === 'ready' ? $('#kd-ready-h') : kdGrid.querySelector('[data-k="' + f + '"]');
      if (el) (el.querySelector && el.querySelector('button') || el).focus({ preventScroll: true });
    }
    kdTick();
  }

  /* Reloj de cada comanda: se actualiza en su sitio, sin volver a dibujar */
  function kdTick() {
    const now = Date.now();
    $$('[data-since]', kdPanel).forEach(el => {
      const ms = now - Number(el.dataset.since);
      el.textContent = clock(ms);
      const tk = el.closest('.tk');
      if (tk && !tk.classList.contains('listo')) {
        const late = ms >= KD_LATE * MIN;
        tk.classList.toggle('late', late);
        const badge = tk.querySelector('.tk-late');
        if (badge) badge.hidden = !late;
      }
    });
  }
  const kdStart = () => { clearInterval(kdTimer); kdTimer = setInterval(kdTick, 1000); };
  const kdStop = () => { clearInterval(kdTimer); kdTimer = 0; };

  /* ---- Acciones ---- */
  kdGrid.addEventListener('click', e => {
    const b = e.target.closest('[data-adv]');
    if (!b) return;
    const p = b.dataset.adv.split('|');
    kdFocus = b.dataset.adv;
    advance(Number(p[0]), p[1]);
  });
  kdReady.addEventListener('click', e => {
    const b = e.target.closest('[data-deliver]');
    if (!b) return;
    kdFocus = 'ready';
    deliver(Number(b.dataset.deliver));
  });
  kdFilter.addEventListener('click', e => {
    const b = e.target.closest('[data-st]');
    if (!b) return;
    kdStation = b.dataset.st;
    kdRender();
    const again = kdFilter.querySelector('[data-st="' + kdStation + '"]');
    if (again) again.focus({ preventScroll: true });
  });
  $('#kd-new').addEventListener('click', () => {
    sampleOrder();
    const o = store.orders[store.orders.length - 1];
    toast('Llegó un pedido de prueba: mesa ' + o.table + '.');
  });

  /* Aviso sonoro (solo mientras esta pantalla está abierta) */
  function kdBeep() {
    try {
      kdAudio = kdAudio || new (window.AudioContext || window.webkitAudioContext)();
      if (kdAudio.state === 'suspended') kdAudio.resume();
      const t0 = kdAudio.currentTime;
      [[880, 0], [1175, 0.16]].forEach(n => {
        const osc = kdAudio.createOscillator(), g = kdAudio.createGain(), t = t0 + n[1];
        osc.type = 'sine'; osc.frequency.value = n[0];
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.2, t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);
        osc.connect(g); g.connect(kdAudio.destination);
        osc.start(t); osc.stop(t + 0.26);
      });
    } catch (_) { /* sin audio en este navegador */ }
  }
  kdSnd.addEventListener('click', () => {
    kdSound = !kdSound;
    kdSnd.setAttribute('aria-pressed', String(kdSound));
    kdSnd.textContent = 'Sonido: ' + (kdSound ? 'encendido' : 'apagado');
    if (kdSound) kdBeep();
  });

  /* ---- Agotados ---- */
  const soSel = $('#so-sel'), soList = $('#so-list');
  soSel.innerHTML = '<option value="">Elige un producto</option>' + CATS.map(c =>
    '<optgroup label="' + esc(c.name) + '">' + ITEMS.filter(i => i.cat === c.id).map(i => '<option value="' + i.id + '">' + esc(i.name) + '</option>').join('') + '</optgroup>').join('');
  function soRender() {
    const ids = Array.from(store.soldOut);
    soList.innerHTML = ids.length ? ids.map(id =>
      '<button class="so-chip" type="button" data-un="' + id + '" aria-label="' + esc(ITEM[id].name) + ' está agotado. Volver a activar">' + esc(ITEM[id].name) + '<small>Volver a activar</small></button>').join('')
      : '<span class="note">Ningún producto agotado ahora.</span>';
  }
  $('#so-btn').addEventListener('click', () => {
    const id = soSel.value;
    if (!id) { toast('Elige un producto primero.'); soSel.focus(); return; }
    if (!store.soldOut.has(id)) toggleSoldOut(id);
    soSel.value = '';
  });
  soList.addEventListener('click', e => {
    const b = e.target.closest('[data-un]');
    if (!b) return;
    toggleSoldOut(b.dataset.un);
    $('#so-btn').focus({ preventScroll: true });
  });

  /* ---- Estado compartido y ciclo de vida ---- */
  const kdView = lazyView('panel-c3', 'c3', kdRender);
  onChange(what => {
    if (what === 'orders') {
      const fresh = store.orders.length > kdCount;
      kdCount = store.orders.length;
      if (!kdPanel.hidden) {
        if (fresh) {
          const o = store.orders[store.orders.length - 1];
          kdLive.textContent = 'Llegó un pedido nuevo: mesa ' + o.table + '.';
          if (kdSound) kdBeep();
        }
        kdView();
      }
    } else if (what === 'soldout') { soRender(); }
  });
  document.addEventListener('chapter', e => {
    if (e.detail === 'c3') { soRender(); kdStart(); } else kdStop();
  });
  soRender();

