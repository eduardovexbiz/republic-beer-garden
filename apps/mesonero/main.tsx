// Panel del mesonero (esqueleto): mesas por zona, sus mesas resaltadas, timbres, tareas y cuentas sueltas.
import '@shared/ui/base.css';
import { render } from 'preact';
import { useState } from 'preact/hooks';
import { datos } from '@shared/datos';
import { usarLocal } from '@shared/ui/usarLocal';
import { consumoDe } from '@shared/datos-prueba';
import { fmtUsd } from '@shared/dinero';

const YO = 'p-pedro'; // en Supabase: el usuario con sesión iniciada

function Mesonero() {
  const l = usarLocal();
  const [zona, setZona] = useState(2);
  const [suelta, setSuelta] = useState('');
  if (!l) return <p class="pagina">Cargando…</p>;
  const llamadas = l.llamadas.filter((x) => x.estado === 'pendiente');
  return (
    <main class="pagina">
      {datos.modo === 'prueba' && <p class="aviso-modo">Datos de prueba · Pedro</p>}
      <h1>Mesonero</h1>
      <form class="fx" onSubmit={(e) => { e.preventDefault(); if (suelta.trim()) datos.abrirCuentaSuelta(suelta.trim(), zona).then(() => setSuelta('')); }}>
        <input aria-label="Nombre o ubicación de la cuenta suelta" placeholder="4 del tobo junto a la cabina" value={suelta} onInput={(e) => setSuelta(e.currentTarget.value)} style="flex:1" />
        <button class="prim">+ Cuenta suelta</button>
      </form>
      <div class="fx" role="tablist">{l.zonas.map((z) => <button role="tab" aria-selected={z.id === zona} class={z.id === zona ? 'prim' : ''} onClick={() => setZona(z.id)}>{z.nombre}</button>)}</div>
      <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(120px,1fr));gap:.5rem">
        {l.mesas.filter((m) => m.zona_id === zona).map((m) => {
          const c = l.cuentas.find((x) => x.mesa_id === m.id && x.estado !== 'cerrada');
          const mia = m.mesonero_id === YO;
          const timbre = llamadas.some((x) => x.mesa_id === m.id);
          return <div class="tarj" style={mia ? 'border-color:var(--oro)' : ''}>
            <div class="fx"><b>{m.numero}</b>{mia && <span class="dim">Tuya</span>}</div>
            {timbre ? <span class="pild p-aviso">Timbre</span> : c ? <span>{datos.modo === 'prueba' ? fmtUsd(consumoDe(l, c.id)) : 'Abierta'}</span> : <span class="dim">Libre</span>}
          </div>;
        })}
      </div>
      <section class="tarj"><h2>Timbres</h2>
        {llamadas.length ? llamadas.map((x) => <div class="fx"><span>Mesa {l.mesas.find((m) => m.id === x.mesa_id)?.numero}{x.detalle ? ' · ' + x.detalle : ''}</span><button class="prim" onClick={() => datos.atenderLlamada(x.id)}>Voy</button></div>) : <p class="dim">Sin timbres.</p>}
      </section>
      <section class="tarj"><h2>Tareas de la caja</h2>
        {l.tareas.filter((t) => t.para === YO && t.estado !== 'hecha').map((t) => <div class="fx"><span>{t.texto}</span><button onClick={() => datos.marcarTarea(t.id)}>Hecho</button></div>)}
      </section>
    </main>
  );
}
render(<Mesonero />, document.getElementById('app')!);
