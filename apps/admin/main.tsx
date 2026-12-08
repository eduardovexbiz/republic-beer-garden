// Panel admin: personal, zonas y mesas (mesonero de cada una), carta (agotados), QR de las mesas y tasa del día.
import '@shared/ui/base.css';
import { render } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import QRCode from 'qrcode';
import { datos } from '@shared/datos';
import { alAlertarClave } from '@shared/datos-supabase';
import { reiniciarPrueba } from '@shared/datos-prueba';
import { categorias, productos } from '@shared/carta';
import { fmtUsd } from '@shared/dinero';
import { usarLocal } from '@shared/ui/usarLocal';
import { usarSesion, usarAviso, BandaPrueba, intentar } from '@shared/ui/comun';
import type { Local, Mesa, Rol } from '@shared/tipos';

type Seccion = 'personal' | 'mesas' | 'carta' | 'qr' | 'ajustes';
const SECCIONES: [Seccion, string][] = [['personal', 'Personal'], ['mesas', 'Zonas y mesas'], ['carta', 'Carta'], ['qr', 'Códigos QR'], ['ajustes', 'Tasa y ajustes']];
const ROLES: Record<Rol, string> = { mesonero: 'Mesonero', caja: 'Caja', admin: 'Admin' };

function Admin() {
  const { persona, pantalla, salir } = usarSesion(['admin']);
  const l = usarLocal();
  if (!persona) return <>{pantalla}</>;
  if (!l) return <p class="vacio">Cargando…</p>;
  return <Panel l={l} nombre={persona.nombre} salir={salir} />;
}

function Panel({ l, nombre, salir }: { l: Local; nombre: string; salir: () => void }) {
  const inicial = (location.hash.slice(1) as Seccion) || 'personal';
  const [sec, setSec] = useState<Seccion>(SECCIONES.some(([s]) => s === inicial) ? inicial : 'personal');
  const [aviso, avisar] = usarAviso();
  const ir = (s: Seccion) => { setSec(s); history.replaceState(null, '', '#' + s); };
  return (
    <>
      <BandaPrueba quien={nombre} />
      <header class="cabecera no-imprimir"><h1 class="display">Admin</h1><div class="fila"><span class="dim">{nombre}</span><button class="chip" onClick={salir}>Salir</button></div></header>
      <nav class="panel no-imprimir" aria-label="Secciones" style="padding-bottom:0"><div class="fila">
        {SECCIONES.map(([s, t]) => <button class="chip" aria-pressed={sec === s} onClick={() => ir(s)}>{t}</button>)}
      </div></nav>
      <main class="panel">
        {sec === 'personal' && <Personal l={l} avisar={avisar} />}
        {sec === 'mesas' && <Mesas l={l} avisar={avisar} />}
        {sec === 'carta' && <Carta l={l} avisar={avisar} />}
        {sec === 'qr' && <Qrs l={l} />}
        {sec === 'ajustes' && <Ajustes l={l} avisar={avisar} />}
      </main>
      {aviso}
    </>
  );
}

type P = { l: Local; avisar: (t: string) => void };

function Personal({ l, avisar }: P) {
  const [nombre, setNombre] = useState('');
  const [rol, setRol] = useState<Rol>('mesonero');
  const [correo, setCorreo] = useState('');
  const [clave, setClave] = useState<{ correo: string; clave: string } | null>(null);
  useEffect(() => alAlertarClave((correo, clave) => setClave({ correo, clave })), []);
  const conCorreo = datos.modo === 'supabase';
  return (
    <div class="dos-col">
      <section class="tarj" aria-label="Personal" style="overflow-x:auto">
        <h2 class="display">Personal</h2>
        <table class="tabla">
          <thead><tr><th>Nombre</th><th>Rol</th><th>Mesas</th><th>Estado</th><th></th></tr></thead>
          <tbody>{l.personal.map((p) => (
            <tr><td><b>{p.nombre}</b></td><td>{ROLES[p.rol]}</td>
              <td>{p.rol === 'mesonero' ? l.mesas.filter((m) => m.mesonero_id === p.user_id).map((m) => m.numero).join(', ') || '—' : ''}</td>
              <td>{p.activo ? <span class="pild p-listo">Activo</span> : <span class="pild p-borde">Inactivo</span>}</td>
              <td><button class="chip" onClick={() => intentar(avisar, () => datos.activarPersona(p.user_id, !p.activo), p.activo ? p.nombre + ' ya no puede entrar.' : p.nombre + ' puede entrar otra vez.')}>{p.activo ? 'Desactivar' : 'Activar'}</button></td></tr>
          ))}</tbody>
        </table>
      </section>
      <form class="tarj col" onSubmit={(e) => {
        e.preventDefault(); const n = nombre.trim(); if (!n) return;
        if (conCorreo && !correo.trim()) return avisar('Falta el correo con el que va a entrar.');
        intentar(avisar, async () => { await datos.agregarPersona(n, rol, correo.trim() || undefined); setNombre(''); setCorreo(''); }, n + ' agregado.');
      }}>
        <h2 class="display">Agregar persona</h2>
        <div><label class="etq" for="n">Nombre</label><input id="n" class="campo" value={nombre} onInput={(e) => setNombre(e.currentTarget.value)} required /></div>
        <div><label class="etq" for="r">Rol</label>
          <select id="r" class="campo" value={rol} onChange={(e) => setRol(e.currentTarget.value as Rol)}>{(Object.keys(ROLES) as Rol[]).map((r) => <option value={r}>{ROLES[r]}</option>)}</select></div>
        {conCorreo && <div><label class="etq" for="c">Correo</label><input id="c" class="campo" type="email" value={correo} onInput={(e) => setCorreo(e.currentTarget.value)} required /></div>}
        <button class="btn">Agregar</button>
        <p class="dim chico">{conCorreo ? 'Se crea con una clave temporal que verás aquí una sola vez.' : 'En la versión real se le crea un usuario con correo y clave.'}</p>
        {clave && <div class="tarj" role="alert" style="border-color:var(--oro)">
          <b>Clave temporal de {clave.correo}</b><p class="display" style="font-size:28px;margin:6px 0">{clave.clave}</p>
          <p class="dim chico">Anótala y dásela. No se vuelve a mostrar.</p><button type="button" class="chip" onClick={() => setClave(null)}>Listo</button></div>}
      </form>
    </div>
  );
}

function Mesas({ l, avisar }: P) {
  const [numero, setNumero] = useState('');
  const [zona, setZona] = useState(l.zonas[0]?.id ?? 0);
  const mesoneros = l.personal.filter((p) => p.rol === 'mesonero' && p.activo);
  const ocupada = (m: Mesa) => l.cuentas.some((c) => c.mesa_id === m.id && c.estado !== 'cerrada');
  return (
    <div class="dos-col">
      <div class="col">
        {l.zonas.map((z) => { const ms = l.mesas.filter((m) => m.zona_id === z.id).sort((a, b) => a.numero - b.numero); return (
          <section class="tarj" aria-label={z.nombre} style="overflow-x:auto">
            <div class="fx"><h2 class="display">{z.nombre}</h2><span class="dim">{ms.length} mesas</span></div>
            <table class="tabla"><thead><tr><th>Mesa</th><th>Mesonero</th><th>Ahora</th></tr></thead>
              <tbody>{ms.map((m) => (
                <tr><td><b>{m.numero}</b></td>
                  <td><select class="campo" aria-label={'Mesonero de la mesa ' + m.numero} value={m.mesonero_id ?? ''} onChange={(e) => { const v = e.currentTarget.value || null; intentar(avisar, () => datos.asignarMesonero(m.id, v), 'Mesa ' + m.numero + ' asignada.'); }}>
                    <option value="">Sin asignar</option>{mesoneros.map((p) => <option value={p.user_id}>{p.nombre}</option>)}</select></td>
                  <td>{ocupada(m) ? <span class="pild p-oro">Ocupada</span> : <span class="dim">Libre</span>}</td></tr>
              ))}</tbody></table>
          </section>); })}
      </div>
      <aside class="col">
        <form class="tarj col" onSubmit={(e) => {
          e.preventDefault(); const n = parseInt(numero, 10);
          if (!(n > 0)) return avisar('Escribe el número de la mesa.');
          if (l.mesas.some((m) => m.numero === n)) return avisar('Ya existe la mesa ' + n + '.');
          intentar(avisar, async () => { await datos.agregarMesa(n, zona); setNumero(''); }, 'Mesa ' + n + ' creada. Imprime su QR en Códigos QR.');
        }}>
          <h2 class="display">Agregar mesa</h2>
          <div><label class="etq" for="num">Número</label><input id="num" class="campo" inputmode="numeric" value={numero} onInput={(e) => setNumero(e.currentTarget.value.replace(/\D/g, ''))} /></div>
          <div><label class="etq" for="z">Zona</label><select id="z" class="campo" value={zona} onChange={(e) => setZona(Number(e.currentTarget.value))}>{l.zonas.map((z) => <option value={z.id}>{z.nombre}</option>)}</select></div>
          <button class="btn">Crear mesa</button>
        </form>
        <p class="dim chico tarj">Las cuentas sueltas (barra, gente de pie) las abre el mesonero desde su vista, sin crear mesas.</p>
      </aside>
    </div>
  );
}

function Carta({ l, avisar }: P) {
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('todas');
  const s = q.trim().toLowerCase();
  const lista = productos.filter((p) => (cat === 'todas' || p.categoria_id === cat) && (!s || p.nombre.toLowerCase().includes(s)));
  const agotados = new Set(l.agotados);
  return (
    <section class="tarj col" aria-label="Carta">
      <div class="fx"><h2 class="display">Carta</h2><span class="dim">{agotados.size} agotados</span></div>
      <div class="fila">
        <input class="campo" style="max-width:280px" type="search" placeholder="Buscar producto" aria-label="Buscar producto" value={q} onInput={(e) => setQ(e.currentTarget.value)} />
        <select class="campo" style="max-width:220px" aria-label="Categoría" value={cat} onChange={(e) => setCat(e.currentTarget.value)}>
          <option value="todas">Todas las categorías</option>{categorias.map((c) => <option value={c.id}>{c.nombre}</option>)}</select>
      </div>
      <p class="dim chico">Lo que marques como agotado deja de poderse pedir en todas las mesas al momento.</p>
      <div style="overflow-x:auto"><table class="tabla">
        <thead><tr><th>Producto</th><th>Categoría</th><th style="text-align:right">Precio</th><th>Disponible</th></tr></thead>
        <tbody>{lista.map((p) => { const ag = agotados.has(p.id); return (
          <tr><td><b>{p.nombre}</b>{p.variantes?.length ? <span class="dim chico"> · {p.variantes.length} opciones</span> : null}</td>
            <td class="dim">{categorias.find((c) => c.id === p.categoria_id)?.nombre}</td>
            <td style="text-align:right">{fmtUsd(p.precio_usd)}</td>
            <td><label class="fila" style="gap:6px"><input type="checkbox" checked={!ag} onChange={() => intentar(avisar, () => datos.marcarAgotado(p.id, !ag), ag ? p.nombre + ' disponible.' : p.nombre + ' agotado.')} />
              {ag ? <span class="pild p-error">Agotado</span> : 'Sí'}</label></td></tr>); })}</tbody>
      </table></div>
      <p class="dim chico">Precios y fotos se editan en la carta; en la fase con Supabase se podrán cambiar desde aquí.</p>
    </section>
  );
}

const enlaceMesa = (m: Mesa) => location.origin + '/mesa/?t=' + encodeURIComponent(m.token);

function Qr({ m, zona }: { m: Mesa; zona: string }) {
  const [svg, setSvg] = useState('');
  useEffect(() => { QRCode.toString(enlaceMesa(m), { type: 'svg', margin: 1, errorCorrectionLevel: 'M', color: { dark: '#12201A', light: '#FFFFFF' } }).then(setSvg); }, [m.token]);
  return (
    <figure class="qr">
      <div class="qr-img" role="img" aria-label={'Código QR de la mesa ' + m.numero} dangerouslySetInnerHTML={{ __html: svg }} />
      <figcaption><span class="qr-num">Mesa {m.numero}</span><span>{zona}</span><span class="qr-pie">Escanea para pedir y llamar al mesonero</span></figcaption>
    </figure>
  );
}

function Qrs({ l }: { l: Local }) {
  const [zona, setZona] = useState<number | 0>(0);
  const ms = l.mesas.filter((m) => !zona || m.zona_id === zona).sort((a, b) => a.numero - b.numero);
  return (
    <section class="col" aria-label="Códigos QR">
      <div class="fila no-imprimir">
        <select class="campo" style="max-width:240px" aria-label="Zona" value={zona} onChange={(e) => setZona(Number(e.currentTarget.value))}>
          <option value={0}>Todas las zonas</option>{l.zonas.map((z) => <option value={z.id}>{z.nombre}</option>)}</select>
        <button class="btn" onClick={() => print()}>Imprimir</button>
      </div>
      <p class="dim chico no-imprimir">Cada QR lleva un código secreto de su mesa: solo quien lo escanea puede pedir en ella.{datos.modo === 'prueba' ? ' En modo prueba los códigos son de ejemplo.' : ''}</p>
      <div class="qr-grilla">{ms.map((m) => <Qr m={m} zona={l.zonas.find((z) => z.id === m.zona_id)?.nombre ?? ''} />)}</div>
    </section>
  );
}

function Ajustes({ l, avisar }: P) {
  const [tasa, setTasa] = useState(String(l.tasa));
  return (
    <div class="dos-col">
      <form class="tarj col" onSubmit={(e) => { e.preventDefault(); const v = parseFloat(tasa.replace(',', '.')); if (!(v > 0)) return avisar('Escribe una tasa válida.'); intentar(avisar, () => datos.guardarTasa(v), 'Tasa del día guardada.'); }}>
        <h2 class="display">Tasa del día</h2>
        <div><label class="etq" for="t">Bolívares por dólar</label><input id="t" class="campo" inputmode="decimal" value={tasa} onInput={(e) => setTasa(e.currentTarget.value)} /></div>
        <button class="btn">Guardar</button>
        <p class="dim chico">La caja también puede cambiarla. Los clientes ven sus montos en Bs con esta tasa.</p>
      </form>
      {datos.modo === 'prueba' && <section class="tarj col">
        <h2 class="display">Datos de prueba</h2>
        <p class="dim">Vuelve a la noche de ejemplo: borra los pedidos, pagos y cambios que hiciste probando.</p>
        <button class="btn2" onClick={() => { reiniciarPrueba(); avisar('Datos de prueba reiniciados.'); setTimeout(() => location.reload(), 600); }}>Reiniciar datos de prueba</button>
      </section>}
    </div>
  );
}

render(<Admin />, document.getElementById('app')!);
