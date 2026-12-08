// tools/captura.mjs · Captura de pantalla con Edge/Chrome por CDP (sin dependencias; usa WebSocket de Node 22+).
// Uso:
//   node tools/captura.mjs <archivo.html|url> <salida.png> [--w 390] [--h 844] [--js "codigo"] [--wait 300] [--full] [--medir]
//   --jsfile archivo con el código a ejecutar (alternativa a --js)
//   --print emula medios de impresión
//   --reducido emula prefers-reduced-motion: reduce
//   --js    se ejecuta en la página antes de capturar (puede ser async)
//   --medir imprime si hay scroll horizontal (scrollWidth > ancho)
import { spawn } from 'node:child_process';
import { existsSync, writeFileSync, mkdirSync, mkdtempSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';

const args = process.argv.slice(2);
const flag = (n, d) => { const i = args.indexOf('--' + n); return i < 0 ? d : args[i + 1]; };
const has = n => args.includes('--' + n);
const [entrada, salida] = args.filter((a, i) => !a.startsWith('--') && !(i > 0 && args[i - 1].startsWith('--') && !['full', 'medir', 'print', 'reducido'].includes(args[i - 1].slice(2))));
if (!entrada || !salida) { console.error('Uso: node tools/captura.mjs <html|url> <salida.png> [--w 390] [--h 844] [--js ".."] [--full] [--medir]'); process.exit(2); }

const W = +flag('w', 390), H = +flag('h', 844), ESPERA = +flag('wait', 300);
const url = /^https?:|^file:/.test(entrada) ? entrada : pathToFileURL(resolve(entrada)).href;
const NAVEGADORES = [
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe'];
const exe = NAVEGADORES.find(existsSync);
if (!exe) { console.error('No encontré Edge ni Chrome.'); process.exit(2); }

const puerto = 9300 + Math.floor(Math.random() * 500);
const perfil = mkdtempSync(resolve(tmpdir(), 'cap-'));
const nav = spawn(exe, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run', '--remote-debugging-port=' + puerto, '--user-data-dir=' + perfil, 'about:blank'], { stdio: 'ignore' });
const dormir = ms => new Promise(r => setTimeout(r, ms));

async function destino() {
  for (let i = 0; i < 60; i++) {
    try {
      const l = await (await fetch('http://127.0.0.1:' + puerto + '/json')).json();
      const p = l.find(t => t.type === 'page');
      if (p) return p.webSocketDebuggerUrl;
    } catch { /* aún no abre */ }
    await dormir(250);
  }
  throw new Error('El navegador no respondió.');
}

try {
  const ws = new WebSocket(await destino());
  await new Promise(r => ws.addEventListener('open', r));
  let n = 0; const pend = new Map();
  ws.addEventListener('message', e => {
    const m = JSON.parse(e.data);
    if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); }
    else if (m.method === 'Runtime.exceptionThrown') console.log('ERROR JS:', m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
    else if (m.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(m.params.type)) console.log('CONSOLA ' + m.params.type + ':', m.params.args.map(a => a.value ?? a.description).join(' '));
  });
  const cdp = (method, params = {}) => new Promise((res, rej) => {
    const id = ++n; pend.set(id, m => m.error ? rej(new Error(method + ': ' + m.error.message)) : res(m.result));
    ws.send(JSON.stringify({ id, method, params }));
  });
  const evaluar = async expr => {
    const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error('JS: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text));
    return r.result.value;
  };
  await cdp('Page.enable');
  await cdp('Runtime.enable');
  await cdp('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 2, mobile: true });
  await cdp('Emulation.setTouchEmulationEnabled', { enabled: true });
  if (has('print') || has('reducido')) await cdp('Emulation.setEmulatedMedia', { media: has('print') ? 'print' : '', features: has('reducido') ? [{ name: 'prefers-reduced-motion', value: 'reduce' }] : [] });
  await cdp('Page.navigate', { url });
  await dormir(700);
  await evaluar('document.fonts.ready.then(() => 1)');
  const codigo = flag('jsfile') ? readFileSync(flag('jsfile'), 'utf8') : flag('js');
  if (codigo) { const r = await evaluar('(async()=>{' + codigo + '})()'); if (r !== undefined) console.log('js ->', r); }
  await dormir(ESPERA);
  if (has('medir')) {
    const m = await evaluar('JSON.stringify({ancho: innerWidth, scrollW: document.documentElement.scrollWidth, scrollH: document.documentElement.scrollHeight})');
    const o = JSON.parse(m);
    console.log('medida ' + W + ' px:', m, o.scrollW > o.ancho ? ' << SCROLL HORIZONTAL' : ' sin scroll horizontal');
  }
  let clip;
  if (has('full')) {
    const alto = await evaluar('document.documentElement.scrollHeight');
    clip = { x: 0, y: 0, width: W, height: alto, scale: 1 };
  }
  const { data } = await cdp('Page.captureScreenshot', { format: 'png', captureBeyondViewport: !!clip, ...(clip ? { clip } : {}) });
  mkdirSync(dirname(resolve(salida)), { recursive: true });
  writeFileSync(salida, Buffer.from(data, 'base64'));
  console.log('Captura:', salida);
  ws.close();
} finally {
  nav.kill();
}
process.exit(0);
