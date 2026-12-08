// Vista del cliente (esqueleto). En la fase 1 se porta aquí el prototipo completo (prototipo/src/app).
import '@shared/ui/base.css';
import { datos } from '@shared/datos';
import { productos, categorias, precioDe } from '@shared/carta';
import { fmtUsd } from '@shared/dinero';
import type { LineaPedida } from '@shared/tipos';

const q = new URLSearchParams(location.search);
// El QR lleva ?t=<código>. En modo prueba, ?mesa=12 equivale al código "mesa12".
const token = q.get('t') ?? (datos.modo === 'prueba' && q.get('mesa') ? 'mesa' + q.get('mesa') : '');
const app = document.getElementById('app')!;
let carrito: LineaPedida[] = [];

const h = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));

async function pintar() {
  if (!token) { app.innerHTML = '<main class="pagina"><p>Escanea el QR de tu mesa o <a href="/">escribe su número</a>.</p></main>'; return; }
  let e;
  try { e = await datos.estadoMesa(token); } catch { app.innerHTML = '<main class="pagina"><p>No encontramos esa mesa. <a href="/">Escribe el número</a>.</p></main>'; return; }
  const cerveza = productos.filter((p) => p.categoria_id === 'cerveza').slice(0, 4);
  const total = carrito.reduce((s, l) => s + l.cantidad * precioDe(productos.find((p) => p.id === l.producto_id)!, l.variante), 0);
  app.innerHTML = `
    ${datos.modo === 'prueba' ? '<p class="aviso-modo">Datos de prueba</p>' : ''}
    <main class="pagina">
      <div class="fx"><h1>Mesa ${e.mesa}</h1><span class="dim">${h(e.zona)} · cuenta ${fmtUsd(e.consumo)}</span></div>
      <h2>${h(categorias.find((c) => c.id === 'cerveza')!.nombre)}</h2>
      ${cerveza.map((p) => `<div class="tarj fx"><div><b>${h(p.nombre)}</b><div class="dim">${(p.variantes ?? []).map((v) => h(v.label) + ' ' + fmtUsd(v.price)).join(' · ')}</div></div>
        ${(p.variantes ?? [{ label: '', price: p.precio_usd }]).map((v) => `<button data-p="${p.id}" data-v="${h(v.label)}">+ ${h(v.label || 'Agregar')}</button>`).join('')}</div>`).join('')}
      <button class="prim" id="pedir" ${carrito.length ? '' : 'disabled'}>Pedir · ${fmtUsd(total)}</button>
      <section class="tarj"><h2>Tu cuenta</h2>${e.pedidos.map((p) => `<p>Ronda ${p.numero} · <span class="pild p-prep">${p.estado}</span><br>${p.lineas.map((l) => `${l.cantidad} ${h(l.nombre)} ${h(l.variante ?? '')}`).join(', ')}</p>`).join('') || '<p class="dim">Aún no has pedido.</p>'}</section>
    </main>
    <button class="prim" id="timbre" style="position:fixed;right:16px;bottom:16px;border-radius:999px;width:88px;height:88px">Timbre</button>`;
  app.querySelectorAll<HTMLButtonElement>('button[data-p]').forEach((b) => (b.onclick = () => { carrito.push({ producto_id: b.dataset.p!, variante: b.dataset.v || undefined, cantidad: 1 }); pintar(); }));
  app.querySelector<HTMLButtonElement>('#pedir')!.onclick = async () => { await datos.pedir(token, carrito); carrito = []; pintar(); };
  app.querySelector<HTMLButtonElement>('#timbre')!.onclick = async () => { await datos.llamar(token); alertaBreve('Avisamos a tu mesonero.'); };
}
function alertaBreve(t: string) { const d = document.createElement('p'); d.className = 'aviso-modo'; d.setAttribute('role', 'status'); d.textContent = t; document.body.prepend(d); setTimeout(() => d.remove(), 4000); }
datos.alCambiar(pintar);
pintar();
