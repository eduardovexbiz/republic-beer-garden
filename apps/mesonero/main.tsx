// Panel del mesonero: todo el local por zonas (sus mesas resaltadas), timbres, tareas de la caja y cuentas sueltas.
import '@shared/ui/base.css';
import { render } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { datos } from '@shared/datos';
import { usarLocal, nombreCuenta } from '@shared/ui/usarLocal';
import { totalDe } from '@shared/datos-prueba';
import { fmtUsd } from '@shared/dinero';
import { usarSesion, usarAviso, BandaPrueba, intentar, hace } from '@shared/ui/comun';
import { DetalleCuenta } from '@shared/ui/DetalleCuenta';
import { ding } from '@shared/ui/sonido';
import type { Local } from '@shared/tipos';

function Mesonero() {
  const { persona, pantalla, salir } = usarSesion(['mesonero', 'admin']);
  const l = usarLocal();
  if (!persona) return <>{pantalla}</>;
  if (!l) return <p class="vacio">Cargando…</p>;
  return <Panel l={l} yo={persona.user_id} nombre={persona.nombre} salir={salir} />;
}

function Panel({ l, yo, nombre, salir }: { l: Local; yo: string; nombre: string; salir: () => void }) {
  const [zona, setZona] = useState(() => l.mesas.find((m) => m.mesonero_id === yo)?.zona_id ?? l.zonas[0]?.id ?? 1);
  const [soloMias, setSoloMias] = useState(false);
  const [abierta, setAbierta] = useState<string | null>(null);
  const [suelta, setSuelta] = useState('');
  const [aviso, avisar] = usarAviso();
  const llamadas = l.llamadas.filter((x) => x.estado === 'pendiente').sort((a, b) => a.creada_en.localeCompare(b.creada_en));
  const tareas = l.tareas.filter((t) => t.para === yo && t.estado !== 'hecha');
  const nuevos = l.pedidos.filter((p) => p.estado === 'enviado').length;
  const porVerificar = l.pagos.filter((p) => p.estado === 'por_verificar').length;
  // Suena cuando sube la cantidad de timbres, pedidos nuevos o tareas
  const previo = useRef(llamadas.length + nuevos + tareas.length);
  useEffect(() => { const ahora = llamadas.length + nuevos + tareas.length; if (ahora > previo.current) ding(); previo.current = ahora; });

  const cuentaDeMesa = (mesaId: number) => l.cuentas.find((c) => c.mesa_id === mesaId && c.estado !== 'cerrada');
  const mesas = l.mesas.filter((m) => m.zona_id === zona && (!soloMias || m.mesonero_id === yo)).sort((a, b) => a.numero - b.numero);
  const sueltas = l.cuentas.filter((c) => c.mesa_id == null && c.estado !== 'cerrada' && c.zona_id === zona);
  const abrirMesa = (numero: number, mesaId: number) => { const c = cuentaDeMesa(mesaId); if (c) setAbierta(c.id); else intentar(avisar, async () => setAbierta(await datos.abrirCuentaMesa(numero)), 'Cuenta abierta en la mesa ' + numero + '.'); };

  return (
    <>
      <BandaPrueba quien={nombre} />
      <header class="cabecera"><h1 class="display">Mesonero · {nombre}</h1><div class="fila">
        {nuevos > 0 && <span class="pild p-prep">{nuevos} pedido{nuevos > 1 ? 's' : ''} nuevo{nuevos > 1 ? 's' : ''}</span>}
        {porVerificar > 0 && <span class="pild p-aviso">{porVerificar} pago{porVerificar > 1 ? 's' : ''} por verificar</span>}
        <button class="chip" onClick={salir}>Salir</button></div></header>
      <main class="panel dos-col">
        <section class="col" aria-label="Mesas">
          <div class="fila" role="tablist" aria-label="Zonas">{l.zonas.map((z) => <button role="tab" class="chip" aria-selected={z.id === zona} onClick={() => setZona(z.id)}>{z.nombre}</button>)}
            <label class="fila chico" style="margin-left:auto"><input type="checkbox" checked={soloMias} onChange={(e) => setSoloMias(e.currentTarget.checked)} style="width:22px;height:22px" /> Solo mis mesas</label></div>
          <div class="grilla-mesas">
            {mesas.map((m) => {
              const c = cuentaDeMesa(m.id); const mia = m.mesonero_id === yo;
              const timbre = llamadas.find((x) => x.mesa_id === m.id);
              const nuevo = c && l.pedidos.some((p) => p.cuenta_id === c.id && p.estado === 'enviado');
              const pago = c && l.pagos.some((p) => p.cuenta_id === c.id && p.estado === 'por_verificar');
              return (
                <button class={'mesa' + (mia ? ' mia' : '') + (c ? '' : ' libre')} onClick={() => abrirMesa(m.numero, m.id)} aria-label={`Mesa ${m.numero}${mia ? ', tuya' : ''}`}>
                  <span class="fx"><span class="num">{m.numero}</span>{mia && <span class="dim chico">Tuya</span>}</span>
                  {timbre ? <span class="pild p-aviso">{timbre.motivo === 'punto_de_venta' ? 'Pide el punto' : 'Timbre'}</span>
                    : nuevo ? <span class="pild p-prep">Pedido nuevo</span> : pago ? <span class="pild p-aviso">Verificar pago</span>
                    : c ? <span>{fmtUsd(totalDe(l, c.id))}</span> : <span class="dim">Libre</span>}
                </button>);
            })}
          </div>
          <h2 class="display" style="margin-top:8px">Cuentas sueltas</h2>
          {sueltas.map((c) => <button class="tarj fx" style="font:inherit;color:inherit;cursor:pointer;text-align:left" onClick={() => setAbierta(c.id)}><span>{nombreCuenta(l, c)}</span><span>{fmtUsd(totalDe(l, c.id))}</span></button>)}
          <form class="fila" onSubmit={(e) => { e.preventDefault(); const n = suelta.trim(); if (n) intentar(avisar, async () => { setAbierta(await datos.abrirCuentaSuelta(n, zona)); setSuelta(''); }, 'Cuenta suelta abierta.'); }}>
            <label class="solo-lector" for="suelta">Nombre o ubicación de la cuenta suelta</label>
            <input id="suelta" class="campo grow" placeholder="4 del tobo junto a la cabina" value={suelta} onInput={(e) => setSuelta(e.currentTarget.value)} />
            <button class="btn">+ Cuenta suelta</button>
          </form>
        </section>
        <aside class="col">
          <section class="tarj col" aria-label="Timbres"><h2 class="display">Timbres</h2>
            {llamadas.map((x) => { const m = l.mesas.find((y) => y.id === x.mesa_id); const mia = m?.mesonero_id === yo; return (
              <div class="fx" style={mia ? '' : 'opacity:.75'}><span><b>Mesa {m?.numero}</b> · {x.motivo === 'punto_de_venta' ? 'pide el punto de venta' : x.motivo === 'cuenta' ? 'pide la cuenta' : (x.detalle ?? 'te llama')}<br /><span class="dim chico">{hace(x.creada_en)}{mia ? '' : ' · no es tuya'}</span></span>
                <button class="btn" onClick={() => intentar(avisar, () => datos.atenderLlamada(x.id))}>Voy</button></div>); })}
            {!llamadas.length && <p class="dim">Sin timbres.</p>}
          </section>
          <section class="tarj col" aria-label="Tareas de la caja"><h2 class="display">Tareas de la caja</h2>
            {tareas.map((t) => <div class="fx"><span>{t.texto}<br /><span class="dim chico">{hace(t.creada_en)}</span></span><button class="btn2" onClick={() => intentar(avisar, () => datos.marcarTarea(t.id))}>Hecho</button></div>)}
            {!tareas.length && <p class="dim">Nada pendiente.</p>}
          </section>
        </aside>
      </main>
      <DetalleCuenta l={l} cuentaId={abierta} alCerrar={() => setAbierta(null)} avisar={avisar} />
      {aviso}
    </>
  );
}
render(<Mesonero />, document.getElementById('app')!);
