// Vista del cliente: bienvenida, carta, pedido, cuenta abierta, Pago Móvil y timbre fijo.
import '@shared/ui/base.css';
import { render } from 'preact';
import { useEffect, useMemo, useState } from 'preact/hooks';
import { datos } from '@shared/datos';
import { productos, categorias, precioDe, visibleHoy, ALCOHOL, producto } from '@shared/carta';
import { fotoDe, FOTO_HERO } from '@shared/fotos';
import { fmtUsd, fmtBs, SERVICIO, redondear } from '@shared/dinero';
import { CONFIG } from '@shared/config';
import { Hoja, usarAviso, BandaPrueba, intentar, ESTADO_PEDIDO, hace } from '@shared/ui/comun';
import type { EstadoMesa, LineaPedida, Producto } from '@shared/tipos';

type Vista = 'inicio' | 'carta' | 'pedido' | 'cuenta' | 'pagar';
type LineaCarrito = LineaPedida & { clave: string };
const q = new URLSearchParams(location.search);
// El QR lleva ?t=<código secreto>. En modo prueba, ?mesa=12 equivale al código "mesa12".
const tokenInicial = q.get('t') ?? (datos.modo === 'prueba' && q.get('mesa') ? 'mesa' + q.get('mesa') : '');
const vistaDeHash = (): Vista => (['carta', 'pedido', 'cuenta', 'pagar'].includes(location.hash.slice(1)) ? location.hash.slice(1) as Vista : 'inicio');
const ir = (v: Vista) => { if (vistaDeHash() !== v) history.pushState(null, '', '#' + v); dispatchEvent(new HashChangeEvent('hashchange')); };

function App() {
  const [token, setToken] = useState(tokenInicial);
  const [estado, setEstado] = useState<EstadoMesa | null>(null);
  const [error, setError] = useState('');
  const [vista, setVista] = useState<Vista>(vistaDeHash());
  const [carrito, setCarrito] = useState<LineaCarrito[]>([]);
  const [aviso, avisar] = usarAviso();

  useEffect(() => { const f = () => setVista(vistaDeHash()); addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);
  useEffect(() => {
    if (!token) return;
    const cargar = () => datos.estadoMesa(token).then((e) => { setEstado(e); setError(''); }).catch(() => setError('No encontramos esa mesa.'));
    cargar(); return datos.alCambiar(cargar);
  }, [token]);

  if (!token || error) return <ElegirMesa error={error} alElegir={(n) => { setToken('mesa' + n); history.replaceState(null, '', '?mesa=' + n); }} />;
  if (!estado) return <p class="vacio">Cargando tu mesa…</p>;

  const agregar = (l: LineaPedida) => setCarrito((c) => {
    const clave = `${l.producto_id}|${l.variante ?? ''}|${l.nota ?? ''}`;
    const igual = c.find((x) => x.clave === clave);
    return igual ? c.map((x) => (x === igual ? { ...x, cantidad: Math.min(99, x.cantidad + l.cantidad) } : x)) : [...c, { ...l, clave }];
  });
  const props = { estado, token, carrito, setCarrito, agregar, avisar };
  return (
    <>
      <BandaPrueba />
      {vista === 'inicio' && <Inicio {...props} />}
      {vista === 'carta' && <Carta {...props} />}
      {vista === 'pedido' && <Pedido {...props} />}
      {vista === 'cuenta' && <Cuenta {...props} />}
      {vista === 'pagar' && <Pagar {...props} />}
      <Timbre token={token} avisar={avisar} />
      {aviso}
    </>
  );
}
type Props = { estado: EstadoMesa; token: string; carrito: LineaCarrito[]; setCarrito: (f: (c: LineaCarrito[]) => LineaCarrito[]) => void; agregar: (l: LineaPedida) => void; avisar: (t: string) => void };

function ElegirMesa({ error, alElegir }: { error: string; alElegir: (n: number) => void }) {
  const [n, setN] = useState('');
  return (
    <main class="col" style="padding:24px;max-width:480px;margin:0 auto">
      <BandaPrueba />
      <h1 class="display">{CONFIG.nombre}</h1>
      {error && <p role="alert" style="color:var(--error)">{error}</p>}
      {datos.modo === 'prueba' ? (
        <form class="col" onSubmit={(e) => { e.preventDefault(); const v = parseInt(n, 10); if (v > 0) alElegir(v); }}>
          <label class="etq" for="num">Escribe el número de tu mesa</label>
          <input id="num" class="campo" inputmode="numeric" pattern="[0-9]*" value={n} onInput={(e) => setN(e.currentTarget.value)} required />
          <button class="btn">Entrar</button>
        </form>
      ) : <p>Escanea el código QR que está en tu mesa. Si no lo encuentras, pídeselo a tu mesonero.</p>}
    </main>
  );
}

function Inicio({ estado }: Props) {
  return (
    <main class="col" style="padding:16px 16px 140px;max-width:560px;margin:0 auto">
      <img src={FOTO_HERO} alt="" style="width:100%;height:42vh;object-fit:cover;border-radius:26px" />
      <h1 class="display" style="font-size:56px">Mesa {estado.mesa}</h1>
      <p class="dim">{estado.zona}{estado.mesonero ? ` · te atiende ${estado.mesonero}` : ''}</p>
      {estado.cuentaId && <p class="tarj">Tu cuenta va en <b>{fmtUsd(redondear(estado.consumo * (1 + SERVICIO)))}</b>. <a href="#cuenta" onClick={(e) => { e.preventDefault(); ir('cuenta'); }}>Ver cuenta</a></p>}
      <button class="btn ancho" onClick={() => ir('carta')}>Ver la carta</button>
      <p class="dim chico">Pide desde aquí y te lo llevan a la mesa. Pagas al final, cuando quieras.</p>
    </main>
  );
}

function Carta({ estado, carrito, agregar }: Props) {
  const [cat, setCat] = useState('cerveza');
  const [buscar, setBuscar] = useState('');
  const [abierto, setAbierto] = useState<Producto | null>(null);
  const lista = useMemo(() => {
    const t = buscar.trim().toLowerCase();
    return productos.filter(visibleHoy).filter((p) => (t ? (p.nombre + ' ' + (p.descripcion ?? '')).toLowerCase().includes(t) : p.categoria_id === cat));
  }, [cat, buscar]);
  const cats = categorias.filter((c) => productos.some((p) => p.categoria_id === c.id && visibleHoy(p)));
  const total = carrito.reduce((s, l) => s + l.cantidad * precioDe(producto(l.producto_id)!, l.variante), 0);
  const n = carrito.reduce((s, l) => s + l.cantidad, 0);
  return (
    <main class="col" style="padding:16px 16px 180px;max-width:640px;margin:0 auto">
      <div class="fx"><h1 class="display">Mesa {estado.mesa}</h1><button class="chip" onClick={() => ir('cuenta')}>Cuenta {fmtUsd(redondear(estado.consumo * (1 + SERVICIO)))}</button></div>
      <label class="solo-lector" for="buscar">Buscar en la carta</label>
      <input id="buscar" class="campo" type="search" placeholder="Buscar: tobo, tequeños, pizza…" value={buscar} onInput={(e) => setBuscar(e.currentTarget.value)} />
      {!buscar && <div class="fila" role="tablist" aria-label="Categorías" style="flex-wrap:nowrap;overflow-x:auto;padding-bottom:4px">
        {cats.map((c) => <button role="tab" class="chip" aria-selected={c.id === cat} onClick={() => setCat(c.id)}>{c.nombre}</button>)}
      </div>}
      {lista.map((p) => {
        const foto = fotoDe(p); const agotado = estado.agotados.includes(p.id);
        return (
          <button class="tarj fx" style={`text-align:left;font:inherit;color:inherit;cursor:pointer;opacity:${agotado ? 0.55 : 1}`} disabled={agotado} onClick={() => setAbierto(p)}>
            {foto && <img src={foto} alt="" width={84} height={84} loading="lazy" style="width:84px;height:84px;object-fit:cover;border-radius:14px;flex:none" />}
            <span class="grow col" style="gap:2px">
              <b>{p.nombre}</b>
              {p.descripcion && !(p.variantes && p.descripcion.includes('$')) && <span class="dim chico">{p.descripcion}</span>}
              <span>{agotado ? <span class="pild p-error">Agotado</span> : p.variantes ? p.variantes.map((v) => `${v.label} ${fmtUsd(v.price)}`).join(' · ') : fmtUsd(p.precio_usd)}</span>
            </span>
            {!agotado && <span class="mas" aria-hidden="true" style="display:grid;place-items:center">+</span>}
          </button>
        );
      })}
      {!lista.length && <p class="vacio">No encontramos «{buscar}» en la carta.</p>}
      {n > 0 && <div style="position:fixed;left:16px;right:120px;bottom:16px;max-width:520px">
        <button class="btn ancho" onClick={() => ir('pedido')}>Ver pedido · {n} · {fmtUsd(total)}</button></div>}
      <HojaProducto p={abierto} alCerrar={() => setAbierto(null)} alAgregar={(l) => { agregar(l); setAbierto(null); }} />
    </main>
  );
}

function HojaProducto({ p, alCerrar, alAgregar }: { p: Producto | null; alCerrar: () => void; alAgregar: (l: LineaPedida) => void }) {
  const [variante, setVariante] = useState<string | undefined>();
  const [cant, setCant] = useState(1);
  const [nota, setNota] = useState('');
  const [edad, setEdad] = useState(false);
  useEffect(() => { setVariante(p?.variantes?.[0]?.label); setCant(1); setNota(''); setEdad(false); }, [p?.id]);
  if (!p) return <Hoja abierta={false} alCerrar={alCerrar} titulo="">{null}</Hoja>;
  const foto = fotoDe(p, false); const alcohol = ALCOHOL.has(p.categoria_id);
  const precio = precioDe(p, variante);
  return (
    <Hoja abierta={!!p} alCerrar={alCerrar} titulo={p.nombre}>
      {foto && <><img src={foto} alt="" style="width:100%;height:220px;object-fit:cover;border-radius:20px" /><p class="dim chico">Foto de referencia</p></>}
      {p.descripcion && <p class="dim">{p.descripcion}</p>}
      {p.variantes && <fieldset class="fila" style="border:none;padding:0;margin:0"><legend class="etq">Presentación</legend>
        {p.variantes.map((v) => <button type="button" class="chip" aria-pressed={v.label === variante} onClick={() => setVariante(v.label)}>{v.label} · {fmtUsd(v.price)}</button>)}</fieldset>}
      <div><label class="etq" for="nota">Nota para la cocina o la barra (opcional)</label>
        <input id="nota" class="campo" maxLength={140} placeholder="Ej.: vasos para 4, sin cebolla" value={nota} onInput={(e) => setNota(e.currentTarget.value)} /></div>
      {alcohol && <label class="fila"><input type="checkbox" checked={edad} onChange={(e) => setEdad(e.currentTarget.checked)} style="width:24px;height:24px" /> Confirmo que en la mesa todos somos mayores de 18 años</label>}
      <div class="fx">
        <div class="cant" role="group" aria-label="Cantidad"><button onClick={() => setCant(Math.max(1, cant - 1))} aria-label="Menos">−</button><output aria-live="polite">{cant}</output><button onClick={() => setCant(Math.min(99, cant + 1))} aria-label="Más">+</button></div>
        <button class="btn grow" disabled={alcohol && !edad} onClick={() => alAgregar({ producto_id: p.id, variante, cantidad: cant, nota: nota.trim() || undefined })}>Agregar · {fmtUsd(precio * cant)}</button>
      </div>
    </Hoja>
  );
}

function Pedido({ estado, token, carrito, setCarrito, avisar }: Props) {
  const [enviando, setEnviando] = useState(false);
  const total = carrito.reduce((s, l) => s + l.cantidad * precioDe(producto(l.producto_id)!, l.variante), 0);
  const cambiar = (clave: string, d: number) => setCarrito((c) => c.map((l) => (l.clave === clave ? { ...l, cantidad: l.cantidad + d } : l)).filter((l) => l.cantidad > 0));
  return (
    <main class="col" style="padding:16px 16px 140px;max-width:560px;margin:0 auto">
      <div class="fx"><h1 class="display">Tu pedido</h1><button class="chip" onClick={() => ir('carta')}>Seguir pidiendo</button></div>
      <p class="dim">Mesa {estado.mesa} · se suma a tu cuenta abierta.</p>
      {carrito.map((l) => { const p = producto(l.producto_id)!; return (
        <div class="tarj fx">
          <div class="grow"><b>{p.nombre}</b>{l.variante && <span class="dim"> · {l.variante}</span>}{l.nota && <p class="dim chico">{l.nota}</p>}<p>{fmtUsd(precioDe(p, l.variante) * l.cantidad)}</p></div>
          <div class="cant" role="group" aria-label={'Cantidad de ' + p.nombre}><button onClick={() => cambiar(l.clave, -1)} aria-label="Menos">−</button><output>{l.cantidad}</output><button onClick={() => cambiar(l.clave, +1)} aria-label="Más">+</button></div>
        </div>); })}
      {!carrito.length && <p class="vacio">Tu pedido está vacío. <a href="#carta">Ver la carta</a></p>}
      {carrito.length > 0 && <>
        <div class="fx"><b>Total de esta ronda</b><b>{fmtUsd(total)}</b></div>
        <p class="dim chico">Más {Math.round(SERVICIO * 100)} % de servicio en la cuenta.</p>
        <button class="btn ancho" disabled={enviando} onClick={() => { setEnviando(true); intentar(avisar, async () => { await datos.pedir(token, carrito.map(({ clave, ...l }) => l)); setCarrito(() => []); ir('cuenta'); }, 'Listo, tu pedido va en camino.').finally(() => setEnviando(false)); }}>
          {enviando ? 'Enviando…' : `Enviar pedido · ${fmtUsd(total)}`}</button>
      </>}
    </main>
  );
}

const pendienteDe = (e: EstadoMesa) => {
  const total = redondear(e.consumo * (1 + SERVICIO));
  const cubierto = e.pagos.filter((p) => p.estado !== 'rechazado').reduce((s, p) => s + p.monto_usd, 0);
  return { total, pendiente: Math.max(0, redondear(total - cubierto)) };
};

function Cuenta({ estado, token, avisar }: Props) {
  const { total, pendiente } = pendienteDe(estado);
  const servicio = redondear(estado.consumo * SERVICIO);
  return (
    <main class="col" style="padding:16px 16px 140px;max-width:560px;margin:0 auto">
      <div class="fx"><h1 class="display">Tu cuenta</h1><span class="pild p-borde">Mesa {estado.mesa}</span></div>
      {!estado.pedidos.length && <p class="vacio">Aún no has pedido nada.</p>}
      {estado.pedidos.map((p) => { const [t, c] = ESTADO_PEDIDO[p.estado]; return (
        <section class="tarj col" style="gap:6px" aria-label={'Ronda ' + p.numero}>
          <div class="fx"><b>Ronda {p.numero}</b><span class={'pild ' + c}>{t}</span></div>
          {p.lineas.map((l) => <div class="fx"><span>{l.cantidad} {l.nombre}{l.variante ? ' · ' + l.variante : ''}</span><span>{fmtUsd(l.cantidad * l.precio_unit_usd)}</span></div>)}
          <span class="dim chico">{hace(p.creado_en)}</span>
        </section>); })}
      {estado.pedidos.length > 0 && <div class="col" style="gap:4px">
        <div class="fx dim"><span>Consumo</span><span>{fmtUsd(estado.consumo)}</span></div>
        <div class="fx dim"><span>Servicio {Math.round(SERVICIO * 100)} %</span><span>{fmtUsd(servicio)}</span></div>
        <div class="fx" style="font-size:20px"><b>Total</b><b>{fmtUsd(total)}</b></div>
        {estado.tasa > 0 && <span class="dim chico">{fmtBs(redondear(total * estado.tasa))} a tasa {estado.tasa} Bs/$</span>}
      </div>}
      {estado.pagos.map((p) => <div class="fx tarj"><span>{p.medio === 'pago_movil' ? 'Pago Móvil' : p.medio === 'debito' ? 'Débito' : 'Dólares'} · {fmtUsd(p.monto_usd)}{p.referencia ? ' · Ref. ' + p.referencia : ''}</span>
        <span class={'pild ' + (p.estado === 'confirmado' ? 'p-listo' : p.estado === 'rechazado' ? 'p-error' : 'p-aviso')}>{p.estado === 'confirmado' ? 'Confirmado' : p.estado === 'rechazado' ? 'Rechazado' : 'Por verificar'}</span></div>)}
      <button class="btn2 ancho" onClick={() => ir('carta')}>Pedir otra ronda</button>
      {pendiente > 0 && <>
        <button class="btn ancho" onClick={() => ir('pagar')}>Pagar con Pago Móvil · {fmtUsd(pendiente)}</button>
        <button class="btn2 ancho" onClick={() => intentar(avisar, () => datos.llamar(token, 'punto_de_venta'), 'Listo, te llevan el punto de venta.')}>Que me traigan el punto</button>
      </>}
      {estado.pedidos.length > 0 && pendiente === 0 && <p class="tarj">Todo pagado o por verificar. ¡Gracias!</p>}
    </main>
  );
}

function Pagar({ estado, token, avisar }: Props) {
  const { pendiente } = pendienteDe(estado);
  const [ref, setRef] = useState('');
  const [foto, setFoto] = useState<File | null>(null);
  const [enviando, setEnviando] = useState(false);
  const bs = redondear(pendiente * estado.tasa);
  const copiar = (t: string) => navigator.clipboard?.writeText(t).then(() => avisar('Copiado.'), () => avisar('No se pudo copiar.'));
  const pm = CONFIG.pagoMovil;
  return (
    <main class="col" style="padding:16px 16px 140px;max-width:560px;margin:0 auto">
      <div class="fx"><h1 class="display">Pago Móvil</h1><button class="chip" onClick={() => ir('cuenta')}>Volver</button></div>
      <section class="tarj col" style="gap:6px" aria-label="Datos del local">
        {[['Banco', pm.banco], ['Teléfono', pm.telefono], ['RIF', pm.rif]].map(([k, v]) => <div class="fx"><span><span class="dim">{k}</span> {v}</span><button class="chip" onClick={() => copiar(v)}>Copiar</button></div>)}
      </section>
      <div class="fx" style="font-size:20px"><span>Monto</span><b>{fmtBs(bs)}</b></div>
      <p class="dim chico">{fmtUsd(pendiente)} a tasa {estado.tasa} Bs/$, servicio incluido.</p>
      <form class="col" onSubmit={(e) => { e.preventDefault(); setEnviando(true);
        intentar(avisar, async () => { await datos.reportarPagoMovil(token, pendiente, ref.trim(), foto); ir('cuenta'); }, 'Recibimos tu referencia. La caja la confirma en unos minutos.').finally(() => setEnviando(false)); }}>
        <div><label class="etq" for="ref">Número de referencia</label>
          <input id="ref" class="campo" inputmode="numeric" pattern="[0-9]{4,20}" title="Solo números, al menos 4" required value={ref} onInput={(e) => setRef(e.currentTarget.value.replace(/\D/g, ''))} /></div>
        <div><label class="etq" for="foto">Foto del comprobante (opcional)</label>
          <input id="foto" class="campo" type="file" accept="image/*" onChange={(e) => setFoto(e.currentTarget.files?.[0] ?? null)} /></div>
        <button class="btn" disabled={enviando || pendiente <= 0}>{enviando ? 'Enviando…' : 'Enviar referencia'}</button>
      </form>
      <p class="dim chico">Tu pago queda «por verificar» hasta que la caja lo vea en su banco.</p>
    </main>
  );
}

function Timbre({ token, avisar }: { token: string; avisar: (t: string) => void }) {
  const [abierta, setAbierta] = useState(false);
  return (
    <>
      <button class="btn" aria-label="Timbre: llamar al mesonero" onClick={() => { intentar(avisar, () => datos.llamar(token), 'Avisamos a tu mesonero.'); setAbierta(true); }}
        style="position:fixed;right:16px;bottom:16px;width:92px;height:92px;border-radius:999px;background:var(--sup-alta);color:var(--oro);border:4px solid var(--oro);box-shadow:0 10px 24px rgba(0,0,0,.45);z-index:10">Timbre</button>
      <Hoja abierta={abierta} alCerrar={() => setAbierta(false)} titulo="Ya viene tu mesonero">
        <p class="dim">Si quieres, dinos para qué (opcional):</p>
        {CONFIG.motivosTimbre.map((m) => <button class="btn2 ancho" onClick={() => { intentar(avisar, () => datos.llamar(token, 'mesonero', m), 'Listo: «' + m + '».'); setAbierta(false); }}>{m}</button>)}
      </Hoja>
    </>
  );
}

render(<App />, document.getElementById('app')!);
