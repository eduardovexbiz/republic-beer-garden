  /* =====================================================================
     CAPÍTULO 2 · MENÚ (demo del cliente)
     Mesa (QR simulado o número) → menú → pago simulado → seguimiento
     ===================================================================== */
  const scrEl = { scan: $('#scr-scan'), menu: $('#scr-menu'), pay: $('#scr-pay'), track: $('#scr-track') };
  const scroller = $('#mn-scroll');
  const pToast = $('#p-toast');
  let screen = 'scan', pToastT = 0, draft = null, cartOpen = false, query = '', lastCat = null;
  const PLUS = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';
  const MINUS = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14"/></svg>';
  const CHECK = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.500l4.500 4.500L19 7.500"/></svg>';
  const smooth = () => reduceMQ.matches ? 'auto' : 'smooth';

  function pToastShow(msg) {
    pToast.textContent = msg;
    pToast.classList.add('show');
    clearTimeout(pToastT);
    pToastT = setTimeout(() => pToast.classList.remove('show'), 1800);
  }

  function go(name, silent) {
    closeSheet();
    pToast.classList.remove('show');
    screen = name;
    Object.keys(scrEl).forEach(k => { scrEl[k].hidden = k !== name; });
    $$('#mn-steps li').forEach(li => {
      if (li.dataset.s === name) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
    });
    if (name === 'scan') resetScan();
    if (name === 'menu') { $('#tbl-n').textContent = store.table; renderMenu(); syncCart(); }
    if (name === 'pay') renderPay();
    if (name === 'track') renderTrack();
    const h = scrEl[name].querySelector('.scr-title');
    if (h && !silent) h.focus({ preventScroll: true });
  }

  /* ---- 1 · Mesa ---- */
  function buildQr() {
    // Patrón ilustrativo con aspecto de QR (no es un código real)
    const N = 21;
    let seed = 20261005;
    const rnd = () => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296;
    const reserved = (x, y) => (x < 8 && y < 8) || (x > N - 9 && y < 8) || (x < 8 && y > N - 9);
    let d = '';
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (!reserved(x, y) && rnd() > 0.52) d += 'M' + x + ' ' + y + 'h1v1h-1z';
    const finder = (ox, oy) => 'M' + ox + ' ' + oy + 'h7v7h-7zM' + (ox + 1) + ' ' + (oy + 1) + 'v5h5v-5zM' + (ox + 2) + ' ' + (oy + 2) + 'h3v3h-3z';
    d += finder(0, 0) + finder(N - 7, 0) + finder(0, N - 7);
    return '<svg viewBox="0 0 ' + N + ' ' + N + '" shape-rendering="crispEdges" role="img" aria-label="Código QR ilustrativo de la mesa"><path fill="#2A140C" fill-rule="evenodd" d="' + d + '"/></svg>';
  }
  $('#vf-qr').innerHTML = buildQr();
  const vf = $('#vf'), btnScan = $('#btn-scan'), tblIn = $('#tbl-in'), tblErr = $('#tbl-err');
  function resetScan() {
    vf.classList.remove('go', 'ok');
    btnScan.disabled = false;
    tblIn.value = '';
    tblErr.textContent = '';
  }
  function enterTable(n) {
    store.table = n;
    emit('table');
    $('#vf-ok-t').textContent = 'Mesa ' + n;
    vf.classList.add('ok');
    setTimeout(() => go('menu'), reduceMQ.matches ? 0 : 850);
  }
  btnScan.addEventListener('click', () => {
    btnScan.disabled = true;
    vf.classList.add('go');
    setTimeout(() => enterTable(12), reduceMQ.matches ? 0 : 1100);   // "Mesa 12": número ilustrativo
  });
  $('#tbl-form').addEventListener('submit', e => {
    e.preventDefault();
    const v = tblIn.value.trim(), n = Number(v);
    if (!/^\d{1,2}$/.test(v) || n < 1 || n > CONFIG.tables) {
      tblErr.textContent = 'Escribe un número de mesa entre 1 y ' + CONFIG.tables + '.';
      tblIn.focus();
      return;
    }
    tblErr.textContent = '';
    enterTable(n);
  });
  $('#tbl-chip').addEventListener('click', () => go('scan'));

  /* ---- 2 · Menú ---- */
  const norm = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const simpleKey = id => id + '||||';
  const priceText = it => it.variants ? 'Desde ' + money(Math.min.apply(null, it.variants.map(v => v.price))) : money(it.price);

  function ctlHtml(it) {
    const note = soldOutNote(it);
    if (note) return '<span class="it-tag">' + esc(note) + '</span>';
    const q = qtyOf(it.id), name = esc(it.name);
    if (needsSheet(it)) {
      return (q ? '<span class="qbadge" aria-label="' + q + ' en tu pedido">' + q + '</span>' : '') +
        '<button class="add" type="button" data-add="' + it.id + '" aria-label="Elegir opciones de ' + name + '">' + PLUS + '</button>';
    }
    if (!q) return '<button class="add" type="button" data-add="' + it.id + '" aria-label="Agregar ' + name + '">' + PLUS + '</button>';
    return '<div class="stepper"><button class="stp" type="button" data-dec="' + it.id + '" aria-label="Quitar uno de ' + name + '">' + MINUS +
      '</button><span class="qn" aria-label="' + q + ' en tu pedido">' + q + '</span><button class="stp plus" type="button" data-inc="' + it.id + '" aria-label="Agregar otro ' + name + '">' + PLUS + '</button></div>';
  }
  function itemHtml(it) {
    const off = !isAvailable(it);
    return '<article class="it' + (off ? ' so' : '') + '"><button class="it-main" type="button" data-open="' + it.id + '"' + (off ? ' disabled' : '') + '>' +
      '<span class="it-name">' + esc(it.name) + '</span>' + (it.desc ? '<span class="it-desc">' + esc(it.desc) + '</span>' : '') +
      '<span class="it-price">' + priceText(it) + '</span></button><div class="it-ctl" data-ctl="' + it.id + '">' + ctlHtml(it) + '</div></article>';
  }
  function todayHtml() {
    const it = ITEMS.filter(i => i.cat === 'promos' && i.day === TODAY)[0];
    if (!it) return '';
    return '<div class="today"><div class="today-t"><span class="today-k">Promo de hoy, ' + DAYS[TODAY] + '</span><span class="today-n">' + esc(it.name) +
      '</span><span class="today-p">' + money(it.price) + '</span></div><div class="it-ctl" data-ctl="' + it.id + '">' + ctlHtml(it) + '</div></div>';
  }
  function highlightsHtml() {
    return '<h3 class="sec-h">' + icon('star') + 'Destacados</h3><div class="hl-row">' + ITEMS.filter(i => i.hl).map(it =>
      '<button class="hl" type="button" data-open="' + it.id + '"' + (isAvailable(it) ? '' : ' disabled') + '>' + icon(catOf(it).ic) + '<span class="hl-k">' + esc(it.hl) +
      '</span><span class="hl-n">' + esc(it.name) + '</span><span class="hl-p">' + money(it.price) + '</span></button>').join('') + '</div>';
  }
  const SEC_SUB = {
    promos: () => 'Hoy es ' + DAYS[TODAY] + ': solo se puede pedir la promo de hoy.',
    hamburguesas: () => 'Solo por ' + money(2.99, true) + ' agrega tu ración de papas fritas.',
    cerveza: () => 'Por tobo de 10 o por unidad.'
  };
  function sectionsHtml() {
    return CATS.map(c => {
      let list = ITEMS.filter(i => i.cat === c.id);
      if (c.id === 'promos') list = list.slice().sort((a, b) => ((a.day - TODAY + 7) % 7) - ((b.day - TODAY + 7) % 7));
      return '<section class="sec" id="sec-' + c.id + '"><h3 class="sec-h">' + icon(c.ic) + esc(c.name) + '</h3>' +
        (SEC_SUB[c.id] ? '<p class="sec-sub">' + SEC_SUB[c.id]() + '</p>' : '') + list.map(itemHtml).join('') + '</section>';
    }).join('');
  }
  function renderMenu() {
    const list = $('#mn-list');
    if (query) {
      const q = norm(query);
      const hits = ITEMS.filter(i => norm(i.name + ' ' + i.desc + ' ' + catOf(i).name).indexOf(q) > -1);
      list.innerHTML = hits.length
        ? '<p class="sec-sub" style="margin-top:8px">' + hits.length + (hits.length === 1 ? ' resultado' : ' resultados') + '</p>' + hits.map(itemHtml).join('')
        : '<p class="empty">No encontramos “' + esc(query) + '”. Prueba con otra palabra.</p>';
    } else {
      list.innerHTML = todayHtml() + highlightsHtml() + sectionsHtml();
    }
    $('#mn-cats').hidden = !!query;
  }
  function renderCats() {
    $('#mn-cats').innerHTML = CATS.map(c => '<button class="cat" type="button" data-cat="' + c.id + '">' + icon(c.ic) + esc(c.short) + '</button>').join('');
  }
  function setCatOn(id) {
    if (id === lastCat) return;
    lastCat = id;
    const bar = $('#mn-cats');
    $$('.cat', bar).forEach(b => {
      const on = b.dataset.cat === id;
      b.classList.toggle('on', on);
      if (on) bar.scrollLeft = b.offsetLeft - (bar.clientWidth - b.offsetWidth) / 2;
    });
  }
  let spyRaf = 0;
  scroller.addEventListener('scroll', () => {
    if (spyRaf || query) return;
    spyRaf = requestAnimationFrame(() => {
      spyRaf = 0;
      const top = scroller.scrollTop + 70;
      let cur = null;
      CATS.forEach(c => { const s = document.getElementById('sec-' + c.id); if (s && s.offsetTop <= top) cur = c.id; });
      setCatOn(cur);
    });
  }, { passive: true });
  $('#mn-cats').addEventListener('click', e => {
    const b = e.target.closest('[data-cat]');
    const s = b && document.getElementById('sec-' + b.dataset.cat);
    if (s) scroller.scrollTo({ top: s.offsetTop - 6, behavior: smooth() });
  });
  $('#mn-q').addEventListener('input', e => { query = e.target.value.trim(); lastCat = null; renderMenu(); scroller.scrollTop = 0; });

  function syncCart() {
    const n = cartCount();
    $('#cb-n').textContent = n ? n + (n === 1 ? ' producto' : ' productos') : 'Tu pedido está vacío';
    $('#cb-t').textContent = money(cartTotal(), true);
    $('#cb-btn').disabled = !n;
    $$('#mn-list [data-ctl]').forEach(c => {
      const html = ctlHtml(ITEM[c.dataset.ctl]);
      if (c.dataset.h !== html) { c.innerHTML = html; c.dataset.h = html; }
    });
  }
  function quickAdd(id) {
    const it = ITEM[id];
    if (!it || !isAvailable(it)) return;
    if (needsSheet(it)) { openItemSheet(id); return; }
    addToCart({ id: id, qty: 1 });
    pToastShow('Agregado: ' + it.name);
  }
  function dec(id) {
    const l = store.cart.filter(x => x.key === simpleKey(id))[0] || store.cart.filter(x => x.id === id)[0];
    if (l) setLineQty(l.key, l.qty - 1);
  }
  $('#mn-list').addEventListener('click', e => {
    const t = e.target.closest('[data-open],[data-add],[data-inc],[data-dec]');
    if (!t) return;
    if (t.dataset.open) openItemSheet(t.dataset.open);
    else if (t.dataset.add || t.dataset.inc) quickAdd(t.dataset.add || t.dataset.inc);
    else if (t.dataset.dec) dec(t.dataset.dec);
  });
  $$('.cur button').forEach(b => b.addEventListener('click', () => {
    store.cur = b.dataset.cur;
    $$('.cur button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    emit('cur');
  }));
  $('#cb-btn').addEventListener('click', openCartSheet);

  /* ---- Hojas: opciones del producto y carrito ---- */
  const sheetBg = $('#sheet-bg'), sheetEl = $('#sheet');
  let sheetOpener = null;
  function openSheet(html) {
    pToast.classList.remove('show');
    if (sheetBg.hidden) sheetOpener = document.activeElement;
    sheetEl.innerHTML = html;
    sheetBg.hidden = false;
    const x = sheetEl.querySelector('.sh-x');
    if (x) x.focus({ preventScroll: true });
  }
  function closeSheet() {
    if (sheetBg.hidden) return;
    sheetBg.hidden = true;
    sheetEl.innerHTML = '';
    draft = null; cartOpen = false;
    if (sheetOpener && document.contains(sheetOpener)) sheetOpener.focus({ preventScroll: true });
  }
  sheetBg.addEventListener('click', e => { if (e.target === sheetBg) closeSheet(); });
  sheetBg.addEventListener('keydown', e => {
    if (e.key === 'Escape') { e.stopPropagation(); closeSheet(); return; }
    if (e.key !== 'Tab') return;
    const f = $$('button,input,textarea', sheetEl).filter(x => !x.disabled);
    if (!f.length) return;
    if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
    else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
  });
  const XBTN = '<button class="sh-x" type="button" data-close aria-label="Cerrar"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>';

  function itemSheetHtml(it) {
    let h = '<div class="sh-head"><h4 id="sheet-t">' + esc(it.name) + '</h4>' + XBTN + '</div>';
    if (it.desc) h += '<p class="sh-desc">' + esc(it.desc) + '</p>';
    h += '<p class="sh-price" id="sh-price"></p>';
    if (it.variants) {
      h += '<fieldset class="opt-g"><legend>Presentación</legend>' + it.variants.map((v, i) =>
        '<label class="opt"><input type="radio" name="v" value="' + esc(v.label) + '"' + (i === 0 ? ' checked' : '') + '><span>' + esc(v.label) + '</span><em>' + money(v.price) + '</em></label>').join('') + '</fieldset>';
    }
    (it.opts || []).forEach(o => {
      h += '<fieldset class="opt-g"><legend>' + esc(o.label) + '</legend>' + o.choices.map((c, i) =>
        '<label class="opt"><input type="radio" name="o" value="' + esc(c) + '"' + (i === 0 ? ' checked' : '') + '><span>' + esc(c) + '</span></label>').join('') + '</fieldset>';
    });
    if (it.addons) {
      h += '<fieldset class="opt-g"><legend>Extras</legend>' + it.addons.map(a =>
        '<label class="opt"><input type="checkbox" name="a" value="' + a.id + '"><span>' + esc(a.label) + '</span><em>+' + money(a.price, true) + '</em></label>').join('') + '</fieldset>';
    }
    h += '<div class="opt-g"><label for="sh-notes"><b style="font:800 15px/1.2 var(--body)">Notas para la cocina o la barra</b></label>' +
      '<textarea id="sh-notes" maxlength="140" placeholder="Opcional. Ej.: sin cebolla"></textarea></div>';
    h += '<div class="sh-foot"><div class="stepper"><button class="stp" type="button" data-q="-1" aria-label="Quitar uno">' + MINUS + '</button><span class="qn" id="sh-q" aria-live="polite">1</span>' +
      '<button class="stp plus" type="button" data-q="1" aria-label="Agregar uno">' + PLUS + '</button></div><button class="btn primary big" type="button" id="sh-add"></button></div>';
    return h;
  }
  function updateDraft() {
    if (!draft) return;
    const u = unitOf(draft);
    $('#sh-price').textContent = money(u, true) + (draft.qty > 1 ? ' c/u' : '');
    $('#sh-q').textContent = draft.qty;
    $('#sh-add').textContent = 'Agregar · ' + money(u * draft.qty, true);
  }
  function openItemSheet(id) {
    const it = ITEM[id];
    if (!it || !isAvailable(it)) return;
    draft = {
      id: id, qty: 1, notes: '', addons: [],
      variant: it.variants ? it.variants[0].label : null,
      choice: it.opts ? it.opts[0].choices[0] : null
    };
    cartOpen = false;
    openSheet(itemSheetHtml(it));
    updateDraft();
  }

  function cartSheetHtml() {
    const lines = store.cart.map((l, i) => {
      const it = ITEM[l.id], lab = lineLabel(l), nm = esc(it.name);
      return '<div class="cl"><div class="cl-t"><span class="cl-n">' + nm + '</span>' + (lab ? '<span class="cl-o">' + esc(lab) + '</span>' : '') +
        (l.notes ? '<span class="cl-o">Nota: ' + esc(l.notes) + '</span>' : '') + '<span class="cl-p">' + money(unitOf(l) * l.qty, true) + '</span></div>' +
        '<div class="stepper"><button class="stp" type="button" data-li="' + i + '" data-op="-1" aria-label="Quitar uno de ' + nm + '">' + MINUS + '</button><span class="qn">' + l.qty +
        '</span><button class="stp plus" type="button" data-li="' + i + '" data-op="1" aria-label="Agregar otro ' + nm + '">' + PLUS + '</button></div></div>';
    }).join('');
    const t = cartTotal();
    return '<div class="sh-head"><h4 id="sheet-t">Tu pedido</h4>' + XBTN + '</div><p class="sh-desc">Mesa ' + store.table + '</p>' + lines +
      '<div class="tot"><span>Total</span><b>' + fmtUsd(t, true) + '</b></div><p class="tot-bs">' + fmtBs(t * store.rate) + ' a tasa ' + store.rate + '</p>' +
      '<div class="sh-foot"><button class="btn primary big" type="button" data-pay-go>Continuar al pago</button></div>';
  }
  function openCartSheet() {
    if (!cartCount()) return;
    cartOpen = true; draft = null;
    openSheet(cartSheetHtml());
  }
  function refreshCartSheet(focus) {
    if (!cartCount()) { closeSheet(); return; }
    sheetEl.innerHTML = cartSheetHtml();
    const f = focus && sheetEl.querySelector('[data-li="' + focus.i + '"][data-op="' + focus.op + '"]');
    (f || sheetEl.querySelector('.sh-x')).focus({ preventScroll: true });
  }

  sheetEl.addEventListener('click', e => {
    const t = e.target.closest('button');
    if (!t) return;
    if (t.hasAttribute('data-close')) { closeSheet(); return; }
    if (t.hasAttribute('data-pay-go')) { closeSheet(); go('pay'); return; }
    if (t.dataset.q && draft) { draft.qty = Math.max(1, Math.min(99, draft.qty + Number(t.dataset.q))); updateDraft(); return; }
    if (t.id === 'sh-add' && draft) {
      const name = ITEM[draft.id].name, q = draft.qty;
      addToCart(draft);
      closeSheet();
      pToastShow('Agregado: ' + q + '× ' + name);
      return;
    }
    if (t.dataset.li !== undefined) {
      const i = Number(t.dataset.li), l = store.cart[i], op = Number(t.dataset.op);
      if (l) { lastFocus = { i: i, op: t.dataset.op }; setLineQty(l.key, l.qty + op); }
    }
  });
  let lastFocus = null;
  sheetEl.addEventListener('change', e => {
    if (!draft) return;
    const t = e.target;
    if (t.name === 'v') draft.variant = t.value;
    else if (t.name === 'o') draft.choice = t.value;
    else if (t.name === 'a') draft.addons = $$('input[name="a"]:checked', sheetEl).map(x => x.value);
    updateDraft();
  });
  sheetEl.addEventListener('input', e => { if (draft && e.target.id === 'sh-notes') draft.notes = e.target.value; });

  /* ---- 3 · Pago (simulado) ---- */
  let payCur = 'USD';
  function renderPay() {
    payCur = store.cur;
    $('#pay-sum').innerHTML = store.cart.map(l => '<div class="ps"><span>' + l.qty + '× ' + esc(ITEM[l.id].name) + '</span><span>' + fmtUsd(unitOf(l) * l.qty, true) + '</span></div>').join('');
    $('#rate-in').value = String(store.rate);
    updatePay();
  }
  function updatePay() {
    const t = cartTotal();
    const main = payCur === 'USD' ? fmtUsd(t, true) : fmtBs(t * store.rate);
    const other = payCur === 'USD' ? fmtBs(t * store.rate) : fmtUsd(t, true);
    $('#pay-amt').innerHTML = esc(main) + '<small>' + esc(other) + '</small>';
    $$('[data-pay]').forEach(b => b.setAttribute('aria-checked', String(b.dataset.pay === payCur)));
    $('#pay-go').textContent = 'Pagar ' + main + ' (simulado)';
  }
  $$('[data-pay]').forEach(b => b.addEventListener('click', () => { payCur = b.dataset.pay; updatePay(); }));
  $('#rate-in').addEventListener('input', e => {
    const n = Number(String(e.target.value).replace(',', '.'));
    if (isFinite(n) && n > 0 && n < 1000000) { store.rate = n; emit('rate'); updatePay(); }
  });
  $('#pay-back').addEventListener('click', () => go('menu'));
  $('#pay-go').addEventListener('click', () => {
    if (!cartCount()) { go('menu'); return; }
    const btn = $('#pay-go');
    btn.disabled = true;
    btn.textContent = 'Procesando…';
    setTimeout(() => {
      const lines = [];
      store.cart.forEach(l => kdsLines(l).forEach(x => lines.push(x)));
      makeOrder({ table: store.table, mine: true, total: cartTotal(), paidIn: payCur, lines: lines });
      store.cart = [];
      emit('cart');
      emit('orders');
      btn.disabled = false;
      go('track');
    }, reduceMQ.matches ? 0 : 1100);
  });

  /* ---- 4 · Seguimiento ---- */
  const STAGES = ['Recibido', 'Preparando', 'En camino a tu mesa', 'Entregado'];
  const STAGE_HINT = ['Tu pedido llegó a la cocina y a la barra.', 'Ya lo están preparando.', 'Lo llevan a tu mesa.', 'Buen provecho.'];
  const TITLES = ['Pedido recibido', 'Preparando tu pedido', 'Va camino a tu mesa', 'Buen provecho'];
  function myOrder() {
    for (let i = store.orders.length - 1; i >= 0; i--) if (store.orders[i].mine) return store.orders[i];
    return null;
  }
  function stageTimes(o) {
    const starts = Object.keys(o.st).map(k => o.st[k].startedAt).filter(Boolean);
    return [o.createdAt, starts.length ? Math.min.apply(null, starts) : null, o.readyAt, o.deliveredAt];
  }
  function renderTrack() {
    const o = myOrder();
    if (!o) { go('menu'); return; }
    const stage = orderStage(o), times = stageTimes(o);
    $('#trk-h').textContent = TITLES[stage];
    $('#trk-sub').textContent = 'Pedido #' + o.id + ' para la mesa ' + o.table;
    $('#trk').innerHTML = STAGES.map((s, i) => {
      const done = i < stage || (stage === 3 && i === 3), now = i === stage && stage < 3;
      const sub = (done || now) && times[i] ? hhmm(times[i]) + (now ? '. ' + STAGE_HINT[i] : '') : (now ? STAGE_HINT[i] : 'Pendiente');
      return '<li class="' + (done ? 'done' : now ? 'now' : '') + '"' + (now ? ' aria-current="step"' : '') + '><span class="dot">' + CHECK + '</span><div><span class="trk-t">' + s + '</span><span class="trk-h">' + esc(sub) + '</span></div></li>';
    }).join('');
  }
  $('#trk-new').addEventListener('click', () => go('menu'));

  /* ---- Reacciones al estado compartido ---- */
  onChange(what => {
    if (what === 'cart') { syncCart(); if (cartOpen) { refreshCartSheet(lastFocus); lastFocus = null; } }
    else if (what === 'cur' || what === 'rate' || what === 'soldout') {
      if (screen === 'menu') { renderMenu(); syncCart(); }
      if (screen === 'pay' && what !== 'rate') updatePay();
    } else if (what === 'orders' && screen === 'track') renderTrack();
  });

  renderCats();
  go('scan', true);

