  /* Pedidos de ejemplo (datos ilustrativos) para que Cocina y barra no arranque vacía */
  function seedSamples() {
    const a = makeOrder({ table: 4, sample: true, seed: true, ageMs: 9 * MIN, total: 28, lines: [
      { st: 'Parrilla', text: 'Parrilla Mixta', qty: 1, note: '' },
      { st: 'Barra', text: 'Polar Light · Tobo de 10', qty: 1, note: '' }] });
    a.st.Parrilla.status = 'prep'; a.st.Parrilla.startedAt = Date.now() - 5 * MIN;
    a.st.Barra.status = 'listo'; a.st.Barra.readyAt = Date.now() - 2 * MIN;
    makeOrder({ table: 21, sample: true, seed: true, ageMs: 4 * MIN, total: 40.8, lines: [
      { st: 'Cocina', text: 'Davidson Burger', qty: 1, note: 'Sin cebolla' },
      { st: 'Pizzas', text: 'Pizza Peperoni', qty: 2, note: '' }] });
    makeOrder({ table: 9, sample: true, seed: true, ageMs: 90000, total: 18, lines: [
      { st: 'Cocina', text: 'Combo 4: 02 César Burgers + 01 Ración de papas fritas', qty: 1, note: '' },
      { st: 'Barra', text: 'Combo 4: 02 Refrescos', qty: 1, note: '' }] });
  }
  const PRESETS = [
    { total: 29.6, lines: [{ st: 'Cocina', text: 'Bacon Burger', qty: 2, note: 'Una sin tomate', prod: 'Bacon Burger' }, { st: 'Barra', text: 'Corona · Unidad', qty: 2, note: '', prod: 'Corona' }] },
    { total: 33.9, lines: [{ st: 'Pizzas', text: 'Pizza Margarita', qty: 1, note: '', prod: 'Pizza Margarita' }, { st: 'Pizzas', text: 'Calzone Nutella', qty: 1, note: '', prod: 'Calzone Nutella' }, { st: 'Barra', text: 'Jugo Natural Grande', qty: 2, note: '', prod: 'Jugo Natural Grande' }] },
    { total: 68, lines: [{ st: 'Parrilla', text: 'Parrilla 2 Pers', qty: 1, note: '', prod: 'Parrilla 2 Pers' }, { st: 'Cocina', text: 'Tabla Snacks', qty: 1, note: '', prod: 'Tabla Snacks' }, { st: 'Barra', text: 'Heineken · Tobo de 10', qty: 1, note: '', prod: 'Heineken' }] },
    { total: 37, lines: [{ st: 'Cocina', text: 'Club House Bacon', qty: 2, note: '', prod: 'Club House Bacon' }, { st: 'Barra', text: 'Refresco', qty: 2, note: '', prod: 'Refresco' }] }
  ];
  let presetI = 0;
  function sampleOrder() {
    const p = PRESETS[presetI++ % PRESETS.length];
    const table = 1 + Math.floor(Math.random() * CONFIG.tables);
    makeOrder({ table: table, sample: true, total: p.total, lines: p.lines.map(l => Object.assign({}, l)) });
    emit('orders');
  }
  seedSamples();

