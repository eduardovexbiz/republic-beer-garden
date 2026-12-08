// tools/contraste.mjs · Verifica contraste AA de los tokens de la app (sin dependencias).
// Uso: node tools/contraste.mjs   (sale con código 1 si algún par falla)
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const css = readFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'app', 'styles', '00-tokens.css'), 'utf8');
const root = css.match(/:root\s*\{([\s\S]*?)\n\}/)[1];
const T = {};
for (const m of root.matchAll(/--(c-[\w-]+):\s*(#[0-9a-fA-F]{6})/g)) T[m[1]] = m[2];

const lum = hex => {
  const c = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map(v => v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
const ratio = (a, b) => { const [x, y] = [lum(T[a]), lum(T[b])].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

// [primer plano, fondo, mínimo, descripción]
const PARES = [
  ['c-texto', 'c-fondo', 4.5, 'texto sobre Botella'],
  ['c-texto', 'c-superficie', 4.5, 'texto sobre Hoja'],
  ['c-texto', 'c-superficie-alta', 4.5, 'texto sobre Hoja alta'],
  ['c-texto-2', 'c-fondo', 4.5, 'secundario sobre Botella'],
  ['c-texto-2', 'c-superficie', 4.5, 'secundario sobre Hoja'],
  ['c-texto-2', 'c-superficie-alta', 4.5, 'secundario sobre Hoja alta'],
  ['c-texto-tenue', 'c-fondo', 4.5, 'tenue sobre Botella'],
  ['c-accion', 'c-fondo', 4.5, 'Lager sobre Botella'],
  ['c-accion', 'c-superficie', 4.5, 'Lager sobre Hoja'],
  ['c-sobre-accion', 'c-accion', 4.5, 'texto sobre Lager'],
  ['c-sobre-accion', 'c-accion-alta', 4.5, 'texto sobre Lager (hover)'],
  ['c-borde-control', 'c-fondo', 3, 'borde de control sobre Botella (UI)'],
  ['c-borde-control', 'c-superficie', 3, 'borde de control sobre Hoja (UI)'],
  ['c-borde-control', 'c-superficie-alta', 3, 'borde de control sobre Hoja alta (UI)'],
  ['c-tinta', 'c-papel', 4.5, 'tinta sobre Papel'],
  ['c-tinta-2', 'c-papel', 4.5, 'tinta secundaria sobre Papel'],
  ['c-tinta', 'c-texto', 4.5, 'aviso: tinta sobre Espuma'],
  ...['c-listo', 'c-preparando', 'c-demorado', 'c-error'].flatMap(c => [
    [c, 'c-fondo', 4.5, c + ' sobre Botella'],
    [c, 'c-superficie', 4.5, c + ' sobre Hoja'],
    [c, 'c-superficie-alta', 4.5, c + ' sobre Hoja alta']])
];

let fallos = 0;
for (const [fg, bg, min, desc] of PARES) {
  const r = ratio(fg, bg), ok = r >= min;
  if (!ok) fallos++;
  console.log((ok ? 'OK    ' : 'FALLA ') + r.toFixed(2).padStart(5) + ':1  (min ' + min + ')  ' + desc + '  ' + T[fg] + ' / ' + T[bg]);
}
console.log(fallos ? '\n' + fallos + ' par(es) bajo el minimo.' : '\nTodos los pares cumplen AA.');
process.exit(fallos ? 1 : 0);
