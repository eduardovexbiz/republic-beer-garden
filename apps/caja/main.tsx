// Panel de caja: todas las cuentas en vivo, pagos por verificar, timbres, tareas a mesoneros y tasa del día.
import '@shared/ui/base.css';
import { render } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { datos } from '@shared/datos';
import { usarLocal, nombreCuenta, zonaDe, personaDe } from '@shared/ui/usarLocal';
import { totalDe, pagadoDe } from '@shared/datos-prueba';
import { fmtUsd, fmtBs, redondear } from '@shared/dinero';
import { usarSesion, usarAviso, BandaPrueba, intentar, hace } from '@shared/ui/comun';
import { DetalleCuenta } from '@shared/ui/DetalleCuenta';
import { ding } from '@shared/ui/sonido';
import type { Local } from '@shared/tipos';

function Caja() {
  const { persona, pantalla, salir } = usarSesion(['caja', 'admin']);
  const l = usarLocal();
  if (!persona) return <>{pantalla}</>;
  if (!l) return <p class="vacio">Cargando…</p>;
  return <Panel l={l} nombre={persona.nombre} salir={salir} />;
}

function Panel({ l, nombre, salir }: { l: Local; nombre: string; salir: () => void }) {
  const [abierta, setAbierta] = useState<string | null>(null);
  const [para, setPara] = useState(l.personal.find((p) => p.rol === 'mesonero' && p.activo)?.user_id ?? '');
  const [texto, setTexto] = useState('');
  const [tasa, setTasa] = useState(String(l.tasa));
  const [aviso, avisar] = usarAviso();
  const abiertas = l.cuentas.filter((c) => c.estado !== 'cerrada').sort((a, b) => a.abierta_en.localeCompare(b.abierta_en));
  const porVerificar = l.pagos.filter((p) => p.estado === 'por_verificar');
  const timbres = l.llamadas.filter((x) => x.estado === 'pendiente');
  const porCobrar = redondear(abiertas.reduce((s, c) => s + Math.max(0, totalDe(l, c.id) - pagadoDe(l, c.id)), 0));
  const previo = useRef(porVerificar.length);
  useEffect(() => { if (porVerificar.length > previo.current) ding(); previo.current = porVerificar.length; });
  const mesoneros = l.personal.filter((p) => p.rol === 'mesonero' && p.activo);
  const estadoDe = (c: Local['cuentas'][number]) =>
    l.pagos.some((p) => p.cuenta_id === c.id && p.estado === 'por_verificar') ? <span class="pild p-aviso">Verificar pago</span>
    : timbres.some((x) => x.cuenta_id === c.id && x.motivo === 'punto_de_venta') ? <span class="pild p-aviso">Pide el punto</span>
    : l.pedidos.some((p) => p.cuenta_id === c.id && p.estado === 'enviado') ? <span class="pild p-prep">Pedido nuevo</span>
    : <span class="dim">{c.mesa_id == null ? 'Abierta, suelta' : 'Abierta'}</span>;

  return (
    <>
      <BandaPrueba quien={nombre} />
      <header class="cabecera"><h1 class="display">Caja</h1><div class="fila">
        <form class="fila" onSubmit={(e) => { e.preventDefault(); const v = parseFloat(tasa.replace(',', '.')); if (v > 0) intentar(avisar, () => datos.guardarTasa(v), 'Tasa del día guardada.'); }}>
          <label class="etq" for="tasa" style="margin:0">Tasa Bs/$</label><input id="tasa" class="campo" style="width:110px" inputmode="decimal" value={tasa} onInput={(e) => setTasa(e.currentTarget.value)} /><button class="chip">Guardar</button></form>
        <span class="dim">{nombre}</span><button class="chip" onClick={salir}>Salir</button></div></header>
      <main class="panel">
        <div class="stats">
          <div class="tarj stat"><span class="dim">Cuentas abiertas</span><div class="valor">{abiertas.length}</div></div>
          <div class="tarj stat"><span class="dim">Cuentas sueltas</span><div class="valor">{abiertas.filter((c) => c.mesa_id == null).length}</div></div>
          <div class="tarj stat"><span class="dim">Por cobrar</span><div class="valor">{fmtUsd(porCobrar)}</div><span class="dim chico">{fmtBs(redondear(porCobrar * l.tasa))}</span></div>
          <div class="tarj stat"><span class="dim">Pagos por verificar</span><div class="valor">{porVerificar.length}</div></div>
        </div>
        <div class="dos-col">
          <section class="tarj" aria-label="Cuentas abiertas" style="overflow-x:auto">
            <table class="tabla">
              <thead><tr><th>Cuenta</th><th>Zona</th><th>Mesonero</th><th>Rondas</th><th style="text-align:right">Total</th><th>Estado</th></tr></thead>
              <tbody>{abiertas.map((c) => <tr class="clic" tabIndex={0} onClick={() => setAbierta(c.id)} onKeyDown={(e) => { if (e.key === 'Enter') setAbierta(c.id); }}>
                <td><b>{nombreCuenta(l, c)}</b><br /><span class="dim chico">{hace(c.abierta_en)}</span></td><td>{zonaDe(l, c.zona_id)}</td><td>{personaDe(l, c.mesonero_id)}</td>
                <td>{l.pedidos.filter((p) => p.cuenta_id === c.id && p.estado !== 'cancelado').length}</td><td style="text-align:right">{fmtUsd(totalDe(l, c.id))}</td><td>{estadoDe(c)}</td></tr>)}</tbody>
            </table>
            {!abiertas.length && <p class="vacio">No hay cuentas abiertas.</p>}
          </section>
          <aside class="col">
            <section class="tarj col" aria-label="Pagos por verificar"><h2 class="display">Pagos por verificar</h2>
              {porVerificar.map((p) => { const c = l.cuentas.find((x) => x.id === p.cuenta_id); return (
                <div class="col" style="gap:6px;border-bottom:2px solid var(--linea);padding-bottom:10px">
                  <b>{c ? nombreCuenta(l, c) : 'Cuenta'} · {p.medio === 'pago_movil' ? 'Pago Móvil' : p.medio === 'debito' ? 'Débito' : 'Dólares'}</b>
                  <span>{p.monto_bs ? fmtBs(p.monto_bs) + ' · ' : ''}{fmtUsd(p.monto_usd)}</span>
                  <span class="dim chico">{p.referencia ? 'Ref. ' + p.referencia : 'Sin referencia'}{p.captura_path ? ' · con foto' : ''} · {hace(p.creado_en)}</span>
                  <div class="fila"><button class="btn" onClick={() => intentar(avisar, () => datos.confirmarPago(p.id, true), 'Pago confirmado.')}>Confirmar</button><button class="btn2" onClick={() => intentar(avisar, () => datos.confirmarPago(p.id, false), 'Pago rechazado.')}>Rechazar</button></div>
                </div>); })}
              {!porVerificar.length && <p class="dim">Nada por verificar.</p>}
            </section>
            <form class="tarj col" onSubmit={(e) => { e.preventDefault(); const t = texto.trim(); if (t && para) intentar(avisar, async () => { await datos.mandarTarea(para, t); setTexto(''); }, 'Tarea enviada.'); }}>
              <h2 class="display">Mandar tarea</h2>
              <label class="etq" for="para">Para</label>
              <select id="para" class="campo" value={para} onChange={(e) => setPara(e.currentTarget.value)}>{mesoneros.map((p) => <option value={p.user_id}>{p.nombre}</option>)}</select>
              <label class="etq" for="texto">Qué hacer</label>
              <input id="texto" class="campo" placeholder="Lleva el punto a la 14" value={texto} onInput={(e) => setTexto(e.currentTarget.value)} />
              <button class="btn">Enviar</button>
              {l.tareas.filter((t) => t.estado !== 'hecha').map((t) => <p class="dim chico">{personaDe(l, t.para)}: {t.texto} · {hace(t.creada_en)}</p>)}
            </form>
            <section class="tarj col" aria-label="Timbres sin atender"><h2 class="display">Timbres sin atender</h2>
              {timbres.map((x) => <p>Mesa {l.mesas.find((m) => m.id === x.mesa_id)?.numero} · {x.motivo === 'punto_de_venta' ? 'pide el punto' : x.detalle ?? 'timbre'} · <span class="dim">{hace(x.creada_en)}</span></p>)}
              {!timbres.length && <p class="dim">Ninguno.</p>}
            </section>
          </aside>
        </div>
      </main>
      <DetalleCuenta l={l} cuentaId={abierta} alCerrar={() => setAbierta(null)} avisar={avisar} />
      {aviso}
    </>
  );
}
render(<Caja />, document.getElementById('app')!);
