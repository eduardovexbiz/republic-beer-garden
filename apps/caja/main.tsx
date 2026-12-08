// Panel de caja (esqueleto): cuentas en vivo, pagos por verificar y tareas a mesoneros.
import '@shared/ui/base.css';
import { render } from 'preact';
import { useState } from 'preact/hooks';
import { datos } from '@shared/datos';
import { usarLocal, nombreCuenta } from '@shared/ui/usarLocal';
import { consumoDe } from '@shared/datos-prueba';
import { fmtUsd, fmtBs } from '@shared/dinero';

function Caja() {
  const l = usarLocal();
  const [para, setPara] = useState('p-pedro');
  const [texto, setTexto] = useState('');
  if (!l) return <p class="pagina">Cargando…</p>;
  const abiertas = l.cuentas.filter((c) => c.estado !== 'cerrada');
  const porVerificar = l.pagos.filter((p) => p.estado === 'por_verificar');
  return (
    <main class="pagina">
      {datos.modo === 'prueba' && <p class="aviso-modo">Datos de prueba · Carla</p>}
      <h1>Caja</h1>
      <table class="tarj" style="width:100%">
        <thead><tr><th align="left">Cuenta</th><th align="left">Zona</th><th align="left">Mesonero</th><th align="right">Consumo</th><th align="left">Estado</th></tr></thead>
        <tbody>{abiertas.map((c) => <tr>
          <td>{nombreCuenta(l, c)}</td><td>{l.zonas.find((z) => z.id === c.zona_id)?.nombre}</td>
          <td>{l.personal.find((p) => p.user_id === c.mesonero_id)?.nombre ?? '—'}</td>
          <td align="right">{datos.modo === 'prueba' ? fmtUsd(consumoDe(l, c.id)) : '…'}</td><td>{c.estado === 'por_pagar' ? 'Verificar pago' : 'Abierta'}</td></tr>)}</tbody>
      </table>
      <section class="tarj"><h2>Pagos por verificar</h2>
        {porVerificar.map((p) => <div class="fx"><span>{nombreCuenta(l, l.cuentas.find((c) => c.id === p.cuenta_id)!)} · {fmtBs(p.monto_bs ?? 0)} · Ref. {p.referencia}</span>
          <span><button class="prim" onClick={() => datos.confirmarPago(p.id, true)}>Confirmar</button> <button onClick={() => datos.confirmarPago(p.id, false)}>Rechazar</button></span></div>)}
        {!porVerificar.length && <p class="dim">Nada por verificar.</p>}
      </section>
      <form class="tarj" onSubmit={(e) => { e.preventDefault(); if (texto) datos.mandarTarea(para, texto).then(() => setTexto('')); }}>
        <h2>Mandar tarea</h2>
        <div class="fx">
          <select aria-label="Para" value={para} onChange={(e) => setPara(e.currentTarget.value)}>{l.personal.filter((p) => p.rol === 'mesonero').map((p) => <option value={p.user_id}>{p.nombre}</option>)}</select>
          <input aria-label="Qué hacer" value={texto} onInput={(e) => setTexto(e.currentTarget.value)} placeholder="Lleva el punto a la 14" style="flex:1" />
          <button class="prim">Enviar</button>
        </div>
      </form>
    </main>
  );
}
render(<Caja />, document.getElementById('app')!);
