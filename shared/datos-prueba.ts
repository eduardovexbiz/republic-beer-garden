// Datos de prueba en el navegador, con las mismas reglas que las funciones SQL.
// Se guardan en localStorage solo para que varias pestañas (cliente, mesonero, caja) vean lo mismo.
// Nunca se usan cuando hay VITE_SUPABASE_URL.
import type { Datos } from './datos';
import type { Local, Linea } from './tipos';
import { producto, precioDe, categorias } from './carta';
import { redondear } from './dinero';

const CLAVE = 'rbg-datos-prueba-v1';
const id = () => crypto.randomUUID();
const ahora = () => new Date().toISOString();

function inicial(): Local {
  const zonas = [{ id: 1, nombre: 'Discoteca' }, { id: 2, nombre: 'Terraza' }, { id: 3, nombre: 'Pasillo' }, { id: 4, nombre: 'Frente' }];
  const personal = [
    { user_id: 'p-pedro', nombre: 'Pedro', rol: 'mesonero' as const },
    { user_id: 'p-luis', nombre: 'Luis', rol: 'mesonero' as const },
    { user_id: 'p-maria', nombre: 'María', rol: 'mesonero' as const },
    { user_id: 'p-carla', nombre: 'Carla', rol: 'caja' as const },
    { user_id: 'p-admin', nombre: 'Admin del local', rol: 'admin' as const },
  ];
  const zonaDe = (n: number) => (n <= 10 ? 1 : n <= 20 ? 2 : n <= 24 ? 3 : 4);
  const mesoneroDe = (n: number) => (n <= 10 ? 'p-luis' : n <= 20 ? 'p-pedro' : 'p-maria');
  const mesas = Array.from({ length: 28 }, (_, i) => ({ id: i + 1, numero: i + 1, zona_id: zonaDe(i + 1), token: 'mesa' + (i + 1), mesonero_id: mesoneroDe(i + 1) }));
  return { zonas, mesas, personal, cuentas: [], pedidos: [], llamadas: [], tareas: [], pagos: [], tasa: 981 };
}

const leer = (): Local => { try { return JSON.parse(localStorage.getItem(CLAVE) || '') as Local; } catch { return inicial(); } };
const oyentes = new Set<() => void>();
function guardar(l: Local) { localStorage.setItem(CLAVE, JSON.stringify(l)); oyentes.forEach((f) => f()); }
function cambiar<T>(fn: (l: Local) => T): T { const l = leer(); const r = fn(l); guardar(l); return r; }

function mesaPorToken(l: Local, token: string) {
  const m = l.mesas.find((x) => x.token === token);
  if (!m) throw new Error('Mesa no válida');
  return m;
}
const cuentaAbierta = (l: Local, mesaId: number) => l.cuentas.find((c) => c.mesa_id === mesaId && c.estado !== 'cerrada');
export const consumoDe = (l: Local, cuentaId: string) =>
  redondear(l.pedidos.filter((p) => p.cuenta_id === cuentaId && p.estado !== 'cancelado').flatMap((p) => p.lineas).reduce((s, x) => s + x.cantidad * x.precio_unit_usd, 0));

export function crearDatosPrueba(): Datos {
  window.addEventListener('storage', (e) => { if (e.key === CLAVE) oyentes.forEach((f) => f()); });
  const agregarPedido = (l: Local, cuentaId: string, lineas: Parameters<Datos['pedir']>[1]) => {
    const ls: Linea[] = lineas.map((x) => {
      const p = producto(x.producto_id);
      if (!p || !p.disponible) throw new Error('Agotado: ' + x.producto_id);
      const estacion = categorias.find((c) => c.id === p.categoria_id)?.estacion ?? 'Cocina';
      return { producto_id: p.id, nombre: p.nombre, variante: x.variante ?? null, cantidad: x.cantidad, precio_unit_usd: precioDe(p, x.variante), nota: x.nota ?? null, estacion };
    });
    const pid = id();
    l.pedidos.push({ id: pid, cuenta_id: cuentaId, numero: l.pedidos.length + 1, estado: 'enviado', creado_en: ahora(), lineas: ls });
    return pid;
  };
  return {
    modo: 'prueba',
    async estadoMesa(token) {
      const l = leer(); const m = mesaPorToken(l, token); const c = cuentaAbierta(l, m.id);
      return { mesa: m.numero, zona: l.zonas.find((z) => z.id === m.zona_id)?.nombre ?? '', cuentaId: c?.id ?? null,
        pedidos: c ? l.pedidos.filter((p) => p.cuenta_id === c.id) : [], consumo: c ? consumoDe(l, c.id) : 0 };
    },
    async pedir(token, lineas) {
      return cambiar((l) => {
        const m = mesaPorToken(l, token);
        let c = cuentaAbierta(l, m.id);
        if (!c) { c = { id: id(), mesa_id: m.id, nombre: null, zona_id: m.zona_id, mesonero_id: m.mesonero_id, estado: 'abierta', abierta_en: ahora() }; l.cuentas.push(c); }
        return agregarPedido(l, c.id, lineas);
      });
    },
    async llamar(token, motivo = 'mesonero', detalle) {
      cambiar((l) => {
        const m = mesaPorToken(l, token);
        const previa = l.llamadas.find((x) => x.mesa_id === m.id && x.estado === 'pendiente' && x.motivo === motivo && Date.now() - Date.parse(x.creada_en) < 60000);
        if (previa) { previa.detalle = detalle ?? previa.detalle; return; }
        l.llamadas.push({ id: id(), mesa_id: m.id, cuenta_id: cuentaAbierta(l, m.id)?.id ?? null, motivo, detalle: detalle ?? null, estado: 'pendiente', creada_en: ahora() });
      });
    },
    async reportarPagoMovil(token, montoUsd, referencia) {
      return cambiar((l) => {
        const m = mesaPorToken(l, token); const c = cuentaAbierta(l, m.id);
        if (!c) throw new Error('La mesa no tiene cuenta abierta');
        const pid = id();
        l.pagos.push({ id: pid, cuenta_id: c.id, medio: 'pago_movil', monto_usd: montoUsd, monto_bs: redondear(montoUsd * l.tasa), referencia, captura_path: null, estado: 'por_verificar', creado_en: ahora() });
        c.estado = 'por_pagar';
        return pid;
      });
    },
    async local() { return leer(); },
    async abrirCuentaSuelta(nombre, zonaId) {
      return cambiar((l) => { const cid = id(); l.cuentas.push({ id: cid, mesa_id: null, nombre, zona_id: zonaId, mesonero_id: null, estado: 'abierta', abierta_en: ahora() }); return cid; });
    },
    async atenderLlamada(lid) { cambiar((l) => { const x = l.llamadas.find((y) => y.id === lid); if (x) x.estado = 'atendida'; }); },
    async confirmarPago(pid, ok) {
      cambiar((l) => {
        const p = l.pagos.find((x) => x.id === pid); if (!p) return;
        p.estado = ok ? 'confirmado' : 'rechazado';
        const c = l.cuentas.find((x) => x.id === p.cuenta_id);
        if (c) c.estado = ok && l.pagos.filter((x) => x.cuenta_id === c.id && x.estado === 'confirmado').reduce((s, x) => s + x.monto_usd, 0) >= consumoDe(l, c.id) ? 'cerrada' : 'abierta';
      });
    },
    async mandarTarea(para, texto) { cambiar((l) => { l.tareas.push({ id: id(), para, de: 'p-carla', cuenta_id: null, texto, estado: 'pendiente', creada_en: ahora() }); }); },
    async marcarTarea(tid) { cambiar((l) => { const t = l.tareas.find((x) => x.id === tid); if (t) t.estado = 'hecha'; }); },
    alCambiar(fn) { oyentes.add(fn); return () => oyentes.delete(fn); },
  };
}
