// tools/extraer-datos.mjs · Ejecuta en un sandbox la sección de datos del mock y vuelca la carta a data/carta.json.
// Uso: node tools/extraer-datos.mjs   (solo lectura de src/, no cambia el mock)
import { readFileSync, writeFileSync } from 'node:fs';
import vm from 'node:vm';
const core = readFileSync(new URL('../src/js/00-nucleo.js', import.meta.url), 'utf8');
const data = readFileSync(new URL('../src/js/20-datos-estado.js', import.meta.url), 'utf8');
const cfg = core.slice(core.indexOf('const CONFIG'), core.indexOf('/* ---- Aviso breve'));
const code = cfg + data + '\n;({ CONFIG, CATS, ITEMS, STATIONS, DAYS, orders: store.orders });';
const out = vm.runInNewContext(code, { Date, Math, Set, Map, Object, Array, String, Number, JSON });
const carta = {
  fuente: 'Carta entregada por Republic Beer Garden (tal como está en el mock). Precios base en USD.',
  tasaDemo: out.CONFIG.rate, mesas: out.CONFIG.tables, estaciones: out.STATIONS,
  categorias: out.CATS, productos: out.ITEMS,
  pedidosDeEjemplo: out.orders.map(o => ({ mesa: o.table, total: o.total, estaciones: Object.keys(o.st) }))
};
writeFileSync(new URL('../data/carta.json', import.meta.url), JSON.stringify(carta, null, 2));
console.log(out.CATS.length + ' categorías, ' + out.ITEMS.length + ' productos');
