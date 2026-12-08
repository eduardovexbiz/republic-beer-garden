import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { datos } from '../datos';
import { supabase } from '../datos-supabase';
import type { Personal, Rol } from '../tipos';

/** Hoja inferior accesible: <dialog> nativo (Esc y atrás la cierran, el foco queda adentro). */
export function Hoja({ abierta, alCerrar, titulo, children }: { abierta: boolean; alCerrar: () => void; titulo: string; children: ComponentChildren }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current; if (!d) return;
    if (abierta && !d.open) d.showModal();
    if (!abierta && d.open) d.close();
  }, [abierta]);
  return (
    <dialog ref={ref} class="hoja" aria-label={titulo} onClose={alCerrar} onClick={(e) => { if (e.target === ref.current) alCerrar(); }}>
      {abierta && <div class="cuerpo">
        <div class="fx"><h2 class="display">{titulo}</h2><button class="chip" onClick={alCerrar} aria-label="Cerrar">✕</button></div>
        {children}
      </div>}
    </dialog>
  );
}

/** Aviso breve que se lee en voz alta (role=status). */
export function usarAviso(): [ComponentChildren, (t: string) => void] {
  const [texto, setTexto] = useState('');
  useEffect(() => { if (!texto) return; const t = setTimeout(() => setTexto(''), 4000); return () => clearTimeout(t); }, [texto]);
  return [<div role="status" aria-live="polite">{texto && <p class="toast">{texto}</p>}</div>, setTexto];
}

export const BandaPrueba = ({ quien }: { quien?: string }) =>
  datos.modo === 'prueba' ? <p class="banda-prueba">Datos de prueba{quien ? ' · ' + quien : ''}</p> : null;

/** Corre una acción y muestra el error en lugar de tragárselo. */
export const intentar = (aviso: (t: string) => void, fn: () => Promise<unknown>, ok?: string) =>
  fn().then(() => ok && aviso(ok)).catch((e: Error) => aviso(e.message || 'No se pudo. Intenta de nuevo.'));

const CLAVE_SESION = 'rbg-sesion-prueba';
/** Sesión del personal. En modo prueba se elige la persona; con Supabase, correo y clave. */
export function usarSesion(roles: Rol[]): { persona: Personal | null; pantalla: ComponentChildren; salir: () => void } {
  const [persona, setPersona] = useState<Personal | null>(null);
  const [lista, setLista] = useState<Personal[]>([]);
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(true);
  const acepta = (p: Personal | undefined | null) => !!p && p.activo && roles.includes(p.rol);

  useEffect(() => {
    if (datos.modo === 'prueba') {
      datos.local().then((l) => { setLista(l.personal); const guardada = l.personal.find((p) => p.user_id === sessionStorage.getItem(CLAVE_SESION)); if (acepta(guardada)) setPersona(guardada!); setCargando(false); });
    } else {
      supabase!.auth.getUser().then(async ({ data }) => {
        if (data.user) { const { data: p } = await supabase!.from('personal').select('*').eq('user_id', data.user.id).single(); if (acepta(p as Personal)) setPersona(p as Personal); }
        setCargando(false);
      });
    }
  }, []);

  const salir = () => { sessionStorage.removeItem(CLAVE_SESION); if (supabase) supabase.auth.signOut(); setPersona(null); };
  const quienes = lista.filter(acepta);
  const pantalla = cargando ? <p class="vacio">Cargando…</p> : datos.modo === 'prueba' ? (
    <main class="panel" style="max-width:480px">
      <BandaPrueba />
      <h1 class="display">¿Quién eres?</h1>
      <p class="dim">En la versión real cada quien entra con su correo y clave.</p>
      {quienes.map((p) => <button class="btn2 ancho" onClick={() => { sessionStorage.setItem(CLAVE_SESION, p.user_id); setPersona(p); }}>{p.nombre} · {p.rol}</button>)}
    </main>
  ) : (
    <main class="panel" style="max-width:420px">
      <h1 class="display">Entrar</h1>
      <form class="col" onSubmit={async (e) => {
        e.preventDefault(); setError('');
        const f = new FormData(e.currentTarget);
        const { data, error: err } = await supabase!.auth.signInWithPassword({ email: String(f.get('correo')), password: String(f.get('clave')) });
        if (err || !data.user) return setError('Correo o clave incorrectos.');
        const { data: p } = await supabase!.from('personal').select('*').eq('user_id', data.user.id).single();
        if (!acepta(p as Personal)) { await supabase!.auth.signOut(); return setError('Tu usuario no tiene acceso a esta vista.'); }
        setPersona(p as Personal);
      }}>
        <div><label class="etq" for="correo">Correo</label><input class="campo" id="correo" name="correo" type="email" autocomplete="username" required /></div>
        <div><label class="etq" for="clave">Clave</label><input class="campo" id="clave" name="clave" type="password" autocomplete="current-password" required /></div>
        {error && <p role="alert" style="color:var(--error)">{error}</p>}
        <button class="btn">Entrar</button>
      </form>
    </main>
  );
  return { persona, pantalla, salir };
}

export const hace = (iso: string) => {
  const m = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 60000));
  return m < 1 ? 'ahora' : m < 60 ? `hace ${m} min` : `hace ${Math.floor(m / 60)} h ${m % 60} min`;
};
export const ESTADO_PEDIDO: Record<string, [string, string]> = {
  enviado: ['Enviado', 'p-borde'], preparando: ['Preparando', 'p-prep'], listo: ['Listo', 'p-listo'], entregado: ['Entregado', 'p-listo'], cancelado: ['Cancelado', 'p-error'],
};
