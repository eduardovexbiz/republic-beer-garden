// Detalle de una cuenta para el personal (mesonero y caja): rondas, anotar pedidos, pagos y cierre.
import { useMemo, useState } from 'preact/hooks';
import { datos } from '../datos';
import { productos, categorias, precioDe, visibleHoy } from '../carta';
import { consumoDe, totalDe } from '../datos-prueba';
import { fmtUsd, fmtBs, redondear } from '../dinero';
import { Hoja, intentar, ESTADO_PEDIDO, hace } from './comun';
import { nombreCuenta, zonaDe, personaDe } from './usarLocal';
import type { Local, LineaPedida, EstadoPedido } from '../tipos';

const SIGUIENTE: Partial<Record<EstadoPedido, [EstadoPedido, string]>> = { enviado: ['preparando', 'Preparando'], preparando: ['listo', 'Listo'], listo: ['entregado', 'Entregado'] };

export function DetalleCuenta({ l, cuentaId, alCerrar, avisar }: { l: Local; cuentaId: string | null; alCerrar: () => void; avisar: (t: string) => void }) {
  const c = l.cuentas.find((x) => x.id === cuentaId);
  const [anotando, setAnotando] = useState(false);
  const [mesaNueva, setMesaNueva] = useState('');
  if (!c) return <Hoja abierta={false} alCerrar={alCerrar} titulo="">{null}</Hoja>;
  const pedidos = l.pedidos.filter((p) => p.cuenta_id === c.id);
  const pagos = l.pagos.filter((p) => p.cuenta_id === c.id);
  const consumo = consumoDe(l, c.id), total = totalDe(l, c.id);
  const cubierto = redondear(pagos.filter((p) => p.estado !== 'rechazado').reduce((s, p) => s + p.monto_usd, 0));
  const pendiente = Math.max(0, redondear(total - cubierto));
  return (
    <Hoja abierta={!!c} alCerrar={() => { setAnotando(false); alCerrar(); }} titulo={nombreCuenta(l, c)}>
      <p class="dim">{zonaDe(l, c.zona_id)} · atiende {personaDe(l, c.mesonero_id)} · abierta {hace(c.abierta_en)}</p>
      {anotando ? <AnotarRonda l={l} alListo={(lineas) => intentar(avisar, async () => { await datos.pedirEnCuenta(c.id, lineas); setAnotando(false); }, 'Ronda anotada.')} alCancelar={() => setAnotando(false)} /> : <>
        {pedidos.map((p) => { const [t, cls] = ESTADO_PEDIDO[p.estado]; const sig = SIGUIENTE[p.estado]; return (
          <section class="tarj col" style="gap:6px">
            <div class="fx"><b>Ronda {p.numero}</b><span class={'pild ' + cls}>{t}</span></div>
            {p.lineas.map((x) => <div class="fx"><span>{x.cantidad} {x.nombre}{x.variante ? ' · ' + x.variante : ''}<span class="dim"> · {x.estacion}</span>{x.nota && <span class="dim chico"><br />Nota: {x.nota}</span>}</span><span>{fmtUsd(x.cantidad * x.precio_unit_usd)}</span></div>)}
            <div class="fx"><span class="dim chico">{hace(p.creado_en)}</span>
              <span class="fila">{p.estado === 'enviado' && <button class="chip" onClick={() => intentar(avisar, () => datos.avanzarPedido(p.id, 'cancelado'))}>Cancelar</button>}
                {sig && <button class="chip" onClick={() => intentar(avisar, () => datos.avanzarPedido(p.id, sig[0]))}>Marcar {sig[1].toLowerCase()}</button>}</span></div>
          </section>); })}
        {!pedidos.length && <p class="vacio">Sin pedidos todavía.</p>}
        <button class="btn" onClick={() => setAnotando(true)}>+ Anotar ronda</button>
        <div class="col" style="gap:4px">
          <div class="fx dim"><span>Consumo</span><span>{fmtUsd(consumo)}</span></div>
          <div class="fx"><b>Total con servicio</b><b>{fmtUsd(total)}</b></div>
          <div class="fx dim"><span>Por cobrar</span><span>{fmtUsd(pendiente)} · {fmtBs(redondear(pendiente * l.tasa))}</span></div>
        </div>
        {pagos.map((p) => <div class="tarj fx"><span>{p.medio === 'pago_movil' ? 'Pago Móvil' : p.medio === 'debito' ? 'Débito' : 'Dólares'} · {fmtUsd(p.monto_usd)}{p.monto_bs ? ' · ' + fmtBs(p.monto_bs) : ''}{p.referencia ? ' · Ref. ' + p.referencia : ''}{p.captura_path ? ' · con foto' : ''}</span>
          {p.estado === 'por_verificar' ? <span class="fila"><button class="btn" onClick={() => intentar(avisar, () => datos.confirmarPago(p.id, true), 'Pago confirmado.')}>Confirmar</button><button class="btn2" onClick={() => intentar(avisar, () => datos.confirmarPago(p.id, false), 'Pago rechazado.')}>Rechazar</button></span>
            : <span class={'pild ' + (p.estado === 'confirmado' ? 'p-listo' : 'p-error')}>{p.estado === 'confirmado' ? 'Confirmado' : 'Rechazado'}</span>}</div>)}
        {pendiente > 0 && <div class="fila">
          <button class="btn2" onClick={() => intentar(avisar, () => datos.registrarPagoEnMesa(c.id, 'debito', pendiente), 'Débito registrado; confírmalo al ver el voucher.')}>Cobró con punto · {fmtUsd(pendiente)}</button>
          <button class="btn2" onClick={() => intentar(avisar, () => datos.registrarPagoEnMesa(c.id, 'usd_efectivo', pendiente), 'Dólares registrados.')}>Cobró en dólares</button>
        </div>}
        {c.mesa_id == null && <form class="fila" onSubmit={(e) => { e.preventDefault(); const n = parseInt(mesaNueva, 10); if (n) intentar(avisar, () => datos.asignarMesa(c.id, n), 'Cuenta pasada a la mesa ' + n + '.'); }}>
          <label class="etq" for="pasar">Pasar a la mesa</label><input id="pasar" class="campo" style="width:96px" inputmode="numeric" value={mesaNueva} onInput={(e) => setMesaNueva(e.currentTarget.value)} /><button class="btn2">Pasar</button></form>}
        <button class="btn2" onClick={() => { if (pendiente > 0 && !confirmarCierre()) { avisar(`Quedan ${fmtUsd(pendiente)} por cobrar. Toca otra vez para cerrar igual.`); return; } intentar(avisar, async () => { await datos.cerrarCuenta(c.id); alCerrar(); }, 'Cuenta cerrada.'); }}>Cerrar cuenta</button>
      </>}
    </Hoja>
  );
}
// Un cierre con saldo pendiente se confirma dos veces: es raro y no se puede deshacer desde la app.
let ultimoIntento = 0;
const confirmarCierre = () => { const ahora = Date.now(); const ok = ahora - ultimoIntento < 4000; ultimoIntento = ahora; return ok; };

/** Selector de productos para que el mesonero anote una ronda. */
export function AnotarRonda({ l, alListo, alCancelar }: { l: Local; alListo: (lineas: LineaPedida[]) => void; alCancelar: () => void }) {
  const [buscar, setBuscar] = useState('');
  const [lineas, setLineas] = useState<(LineaPedida & { nombre: string; precio: number })[]>([]);
  const lista = useMemo(() => { const t = buscar.trim().toLowerCase(); return t.length < 2 ? [] : productos.filter(visibleHoy).filter((p) => p.nombre.toLowerCase().includes(t) || categorias.find((c) => c.id === p.categoria_id)?.nombre.toLowerCase().includes(t)).slice(0, 12); }, [buscar]);
  const sumar = (id: string, variante: string | undefined, nombre: string, precio: number) => setLineas((ls) => {
    const i = ls.findIndex((x) => x.producto_id === id && x.variante === variante);
    return i >= 0 ? ls.map((x, j) => (j === i ? { ...x, cantidad: Math.min(99, x.cantidad + 1) } : x)) : [...ls, { producto_id: id, variante, cantidad: 1, nombre, precio }];
  });
  return (
    <div class="col">
      <label class="etq" for="buscar-prod">Buscar producto</label>
      <input id="buscar-prod" class="campo" type="search" placeholder="tobo, tequeños, parrilla…" value={buscar} onInput={(e) => setBuscar(e.currentTarget.value)} />
      {lista.map((p) => (p.variantes ?? [{ label: '', price: p.precio_usd }]).map((v) => {
        const agotado = l.agotados.includes(p.id);
        return <button class="tarj fx" style="font:inherit;color:inherit;text-align:left;cursor:pointer" disabled={agotado} onClick={() => sumar(p.id, v.label || undefined, p.nombre + (v.label ? ' · ' + v.label : ''), precioDe(p, v.label || undefined))}>
          <span>{p.nombre}{v.label ? ' · ' + v.label : ''}</span><span>{agotado ? <span class="pild p-error">Agotado</span> : fmtUsd(v.price)}</span></button>;
      }))}
      {lineas.length > 0 && <section class="tarj col" style="gap:6px" aria-label="Ronda por anotar">
        {lineas.map((x, i) => <div class="fx"><span>{x.nombre}</span><div class="cant"><button aria-label="Menos" onClick={() => setLineas((ls) => ls.map((y, j) => (j === i ? { ...y, cantidad: y.cantidad - 1 } : y)).filter((y) => y.cantidad > 0))}>−</button><output>{x.cantidad}</output><button aria-label="Más" onClick={() => setLineas((ls) => ls.map((y, j) => (j === i ? { ...y, cantidad: Math.min(99, y.cantidad + 1) } : y)))}>+</button></div></div>)}
        <div class="fx"><b>Total</b><b>{fmtUsd(lineas.reduce((s, x) => s + x.cantidad * x.precio, 0))}</b></div>
      </section>}
      <div class="fila"><button class="btn" disabled={!lineas.length} onClick={() => alListo(lineas.map(({ nombre, precio, ...x }) => x))}>Anotar ronda</button><button class="btn2" onClick={alCancelar}>Cancelar</button></div>
    </div>
  );
}
