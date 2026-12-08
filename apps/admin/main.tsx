// Panel admin (esqueleto): personal, zonas y mesas con su enlace de QR.
import '@shared/ui/base.css';
import { render } from 'preact';
import { datos } from '@shared/datos';
import { usarLocal } from '@shared/ui/usarLocal';

function Admin() {
  const l = usarLocal();
  if (!l) return <p class="pagina">Cargando…</p>;
  return (
    <main class="pagina">
      {datos.modo === 'prueba' && <p class="aviso-modo">Datos de prueba</p>}
      <h1>Admin</h1>
      <section class="tarj"><h2>Personal</h2>
        <table style="width:100%"><thead><tr><th align="left">Nombre</th><th align="left">Rol</th></tr></thead>
          <tbody>{l.personal.map((p) => <tr><td>{p.nombre}</td><td>{p.rol}</td></tr>)}</tbody></table>
      </section>
      <section class="tarj"><h2>Zonas y mesas</h2>
        {l.zonas.map((z) => <p><b>{z.nombre}</b>: {l.mesas.filter((m) => m.zona_id === z.id).map((m) => <a href={'/mesa/?t=' + encodeURIComponent(m.token)}>{m.numero} </a>)}</p>)}
        <p class="dim">Cada número abre el enlace que va en el QR de esa mesa.</p>
      </section>
    </main>
  );
}
render(<Admin />, document.getElementById('app')!);
