  const catOf = it => CATS.find(c => c.id === it.cat);
  const stationOf = it => catOf(it).st;
  const needsSheet = it => !!(it.opts || it.variants || it.addons);
  const isAvailable = it => !store.soldOut.has(it.id) && (it.day == null || it.day === TODAY);
  const soldOutNote = it => store.soldOut.has(it.id) ? 'Agotado' : (it.day != null && it.day !== TODAY ? 'Solo el ' + DAYS[it.day] : '');

  /* ---- Carrito ---- */
  function unitOf(l) {
    const it = ITEM[l.id];
    let p = it.variants ? it.variants.find(v => v.label === l.variant).price : it.price;
    (l.addons || []).forEach(a => { p += (it.addons.find(x => x.id === a) || {}).price || 0; });
    return r2(p);
  }
  function lineLabel(l) {
    const it = ITEM[l.id], bits = [];
    if (l.variant) bits.push(l.variant);
    if (l.choice) bits.push(l.choice);
    (l.addons || []).forEach(a => bits.push('+ ' + (it.addons.find(x => x.id === a) || {}).label.replace('Agrega tu ', '')));
    return bits.join(' · ');
  }
  const cartCount = () => store.cart.reduce((n, l) => n + l.qty, 0);
  const cartTotal = () => r2(store.cart.reduce((t, l) => t + unitOf(l) * l.qty, 0));
  const qtyOf = id => store.cart.filter(l => l.id === id).reduce((n, l) => n + l.qty, 0);
  function addToCart(d) {
    const addons = (d.addons || []).slice().sort();
    const key = [d.id, d.variant || '', d.choice || '', addons.join('+'), (d.notes || '').trim()].join('|');
    const found = store.cart.find(l => l.key === key);
    if (found) found.qty += d.qty;
    else store.cart.push({ key: key, id: d.id, qty: d.qty, variant: d.variant || null, choice: d.choice || null, addons: addons, notes: (d.notes || '').trim() });
    emit('cart');
  }
  function setLineQty(key, q) {
    const i = store.cart.findIndex(l => l.key === key);
    if (i < 0) return;
    if (q <= 0) store.cart.splice(i, 1); else store.cart[i].qty = Math.min(q, 99);
    emit('cart');
  }

  /* ---- Pedidos: cada estación recibe solo sus líneas ---- */
  const prodName = it => it.cat === 'pizzas' ? 'Pizza ' + it.name : (it.cat === 'clubhouse' && it.name === 'Tradicional' ? 'Club House Tradicional' : it.name);
  function kdsLines(l) {
    const it = ITEM[l.id], out = [];
    const parts = it.parts || [[stationOf(it), it.name]];
    parts.forEach((p, i) => {
      let t = p[1];
      if (it.parts) {
        if (l.choice) t = t.replace('Refrescos o Cervezas', l.choice);
        t = it.name + ': ' + t;
      } else {
        if (l.variant) t += ' · ' + l.variant;
        if (l.choice) t += ' · ' + ((it.opts[0] || {}).pre || '') + l.choice;
      }
      out.push({ st: p[0], text: t, qty: l.qty, note: l.notes || '', prod: i === 0 ? prodName(it) : null });
    });
    if ((l.addons || []).indexOf('papas') > -1) out.push({ st: 'Cocina', text: 'Ración de papas fritas (extra)', qty: l.qty, note: '', prod: null });
    return out;
  }
  function makeOrder(o) {
    const st = {};
    o.lines.forEach(l => {
      (st[l.st] = st[l.st] || { lines: [], status: 'nuevo', startedAt: null, readyAt: null }).lines.push(l);
    });
    const order = {
      id: ++store.seq, table: o.table, mine: !!o.mine, sample: !!o.sample, seed: !!o.seed,
      createdAt: Date.now() - (o.ageMs || 0), total: o.total || 0, paidIn: o.paidIn || 'USD',
      st: st, readyAt: null, deliveredAt: null
    };
    store.orders.push(order);
    return order;
  }
  const allReady = o => Object.keys(o.st).every(k => o.st[k].status === 'listo');
  const orderStage = o => o.deliveredAt ? 3 : allReady(o) ? 2 : Object.keys(o.st).some(k => o.st[k].status !== 'nuevo') ? 1 : 0;
  function advance(id, station) {
    const o = store.orders.find(x => x.id === id);
    if (!o || !o.st[station]) return;
    const s = o.st[station];
    if (s.status === 'nuevo') { s.status = 'prep'; s.startedAt = Date.now(); }
    else if (s.status === 'prep') { s.status = 'listo'; s.readyAt = Date.now(); if (allReady(o)) o.readyAt = Date.now(); }
    emit('orders');
  }
  function deliver(id) {
    const o = store.orders.find(x => x.id === id);
    if (o && !o.deliveredAt && allReady(o)) { o.deliveredAt = Date.now(); emit('orders'); }
  }
  function toggleSoldOut(id) {
    if (store.soldOut.has(id)) store.soldOut.delete(id); else store.soldOut.add(id);
    emit('soldout');
  }
  const zoneOf = n => Math.min(3, Math.floor((n - 1) / (CONFIG.tables / 3)) + 1);
  const MIN = 60000;

