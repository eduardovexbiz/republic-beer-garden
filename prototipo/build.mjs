// build.mjs · Reensambla src/ en archivos HTML únicos (sin dependencias).
// Uso: node build.mjs
// Salidas: dist/index.html (propuesta, 7 capítulos), dist/app/index.html (app de la mesa)
// y dist/estudio/analisis.html (análisis del estudio de usabilidad).
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync, copyFileSync } from 'node:fs';
import { dirname, join, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));
const src = join(root, 'src');
const MIME = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.woff2': 'font/woff2' };

// Cada manifest lista sus partes (relativas a src/) y, opcionalmente, carpetas extra de assets.
const MANIFESTS = ['manifest.json', 'app/manifest.json', 'estudio/manifest.json'];

for (const rel of MANIFESTS) {
  const manifest = JSON.parse(readFileSync(join(src, rel), 'utf8'));
  const assetDirs = (manifest.assetDirs || ['assets']).map(d => join(src, d));
  let html = manifest.parts.map(p => readFileSync(join(src, p), 'utf8')).join('');
  html = html.replace(/\{\{asset:([^}]+)\}\}/g, (_, name) => {
    const dir = assetDirs.find(d => existsSync(join(d, name)));
    if (!dir) throw new Error('Asset no encontrado: ' + name);
    const buf = readFileSync(join(dir, name));
    return 'data:' + (MIME[extname(name).toLowerCase()] || 'application/octet-stream') + ';base64,' + buf.toString('base64');
  });
  const out = join(root, manifest.output);
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, html);
  console.log('Listo:', manifest.output, (Buffer.byteLength(html) / 1024).toFixed(1) + ' KB');
  // Archivos que viajan aparte del HTML (fotos): [carpeta en src, destino, filtro]
  for (const [desde, hacia, filtro] of manifest.copiar || []) {
    const re = new RegExp(filtro || '.'), origen = join(src, desde), destino = join(root, hacia);
    mkdirSync(destino, { recursive: true });
    let n = 0, peso = 0;
    for (const f of readdirSync(origen)) if (re.test(f)) { copyFileSync(join(origen, f), join(destino, f)); n++; peso += readFileSync(join(origen, f)).length; }
    console.log('       ' + hacia + ': ' + n + ' archivos, ' + (peso / 1024).toFixed(0) + ' KB');
  }
}
