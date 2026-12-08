// Datos de prueba en el navegador, con las mismas reglas que las funciones SQL de supabase/migrations.
// Se guardan en localStorage solo para que varias pestañas (cliente, mesonero, caja) vean lo mismo.
// Nunca se usan cuando hay VITE_SUPABASE_URL.
import type { Datos } from './datos';
import type { Local, Linea, Cuenta } from './tipos';
import { producto, precioDe, categorias } from './carta';
import { redondear, SERVICIO } from './dinero';

const CLAVE = 'rbg-datos-prueba-v2';
const id = () => crypto.randomUUID();
const ahora = () => new Date().toISOString();
const haceMin = (m: number) => new Date(Date.now() - m * 60000).toISOString();

function inicial(): Local {
  const zonas = [{ id: 1, nombre: 'Discoteca' }, { id: 2, nombre: 'Terraza' }, { id: 3, nombre: 'Pasillo' }, { id: 4, nombre: 'Frente' }];
  const personal = [
    { user_id: 'p-pedro', nombre: 'Pedro', rol: 'mesonero' as const, activo: true },
    { user_id: 'p-luis', nombre: 'Luis', rol: 'mesonero' as const, activo: true },
    { user_id: 'p-maria', nombre: 'María', rol: 'mesonero' as const, activo: true },
    { user_id: 'p-carla', nombre: 'Carla', rol: 'caja' as const, activo: true },
    { user_id: 'p-admin', nombre: 'Admin del local', rol: 'admin' as const, activo: true },
  ];
  // Cantidades de ejemplo: 10 Discoteca, 10 Terraza, 4 Pasillo, 4 Frente (por confirmar con el local)
  const zonaDe = (n: number) => (n <= 10 ? 1 : n <= 20 ? 2 : n <= 24 ? 3 : 4);
  const mesoneroDe = (n: number) => (n <= 10 ? 'p-luis' : n <= 14 ? 'p-pedro' : n <= 20 ? 'p-luis' : 'p-maria');
  const mesas = Array.from({ length: 28 }, (_, i) => ({ id: i + 1, numero: i + 1, zona_id: zonaDe(i + 1), token: 'mesa' + (i + 1), mesonero_id: mesoneroDe(i + 1) }));
  const l: Local = { zonas, mesas, personal, cuentas: [], pedidos: [], llamadas: [], tareas: [], pagos: [], tasa: 981, agotados: [] };
  // Una noche de ejemplo para que los paneles no arranquen vacíos
  const abrir = (mesa: number | null, nombre: string | null, zona: number, mesonero: string, min: number): Cuenta => {
    const c: Cuenta = { id: id(), mesa_id: mesa, nombre, zona_id: zona, mesonero_id: mesonero, estado: 'abierta', abierta_en: haceMin(min) };
    l.cuentas.push(c); return c;
  };
  const c13 = abrir(13, null, 2, 'p-pedro', 70);
  agregar(l, c13.id, [{ producto_id: 'cerveza-solera-azul', variante: 'Tobo de 10', cantidad: 1 }, { producto_id: 'snacks-tabla-snacks', cantidad: 1 }], 'entregado', 65);
  const c3 = abrir(3, null, 1, 'p-luis', 40);
  agregar(l, c3.id, [{ producto_id: 'parrillas-parrilla-mixta', cantidad: 1 }, { producto_id: 'cerveza-polarcita', variante: 'Unidad', cantidad: 4 }], 'preparando', 12);
  const suelta = abrir(null, '4 del tobo junto a la cabina', 1, 'p-luis', 25);
  agregar(l, suelta.id, [{ producto_id: 'cerveza-polarcita', variante: 'Tobo de 10', cantidad: 1 }], 'entregado', 24);
  return l;
}

function agregar(l: Local, cuentaId: string, lineas: { producto_id: string; variante?: string; cantidad: number; nota?: string }[], estado: Local['pedidos'][number]['estado'] = 'enviado', min = 0) {
  const ls: Linea[] = lineas.map((x) => {
    const p = producto(x.producto_id);
    if (!p || l.agotados.includes(p.id)) throw new Error('Agotado: ' + (p?.nombre ?? x.producto_id));
    if (x.cantidad < 1 || x.cantidad > 99) throw new Error('Cantidad no válida');
    const estacion = categorias.find((c) => c.id === p.categoria_id)?.estacion ?? 'Cocina';
    return { producto_id: p.id, nombre: p.nombre, variante: x.variante ?? null, cantidad: x.cantidad, precio_unit_usd: precioDe(p, x.variante), nota: x.nota ?? null, estacion };
  });
  const pid = id();
  const numero = l.pedidos.filter((p) => p.cuenta_id === cuentaId).length + 1;
  l.pedidos.push({ id: pid, cuenta_id: cuentaId, numero, estado, creado_en: haceMin(min), lineas: ls });
  return pid;
}

const leer = (): Local => { try { return JSON.parse(localStorage.getItem(CLAVE) || '') as Local; } catch { const l = inicial(); localStorage.setItem(CLAVE, JSON.stringify(l)); return l; } };
const oyentes = new Set<() => void>();
function guardar(l: Local) { localStorage.setItem(CLAVE, JSON.stringify(l)); oyentes.forEach((f) => f()); }
function cambiar<T>(fn: (l: Local) => T): T { const l = leer(); const r = fn(l); guardar(l); return r; }
/** Vuelve a la noche de ejemplo (botón en el admin, solo en modo prueba). */
export function reiniciarPrueba() { guardar(inicial()); }

function mesaPorToken(l: Local, token: string) {
  const m = l.mesas.find((x) => x.token === token);
  if (!m) throw new Error('Mesa no válida');
  return m;
}
const cuentaAbierta = (l: Local, mesaId: number) => l.cuentas.find((c) => c.mesa_id === mesaId && c.estado !== 'cerrada');

/** Consumo sin servicio. */
export const consumoDe = (l: Pick<Local, 'pedidos'>, cuentaId: string) =>
  redondear(l.pedidos.filter((p) => p.cuenta_id === cuentaId && p.estado !== 'cancelado').flatMap((p) => p.lineas).reduce((s, x) => s + x.cantidad * x.precio_unit_usd, 0));
export const totalDe = (l: Pick<Local, 'pedidos'>, cuentaId: string) => redondear(consumoDe(l, cuentaId) * (1 + SERVICIO));
export const pagadoDe = (l: Pick<Local, 'pagos'>, cuentaId: string) =>
  redondear(l.pagos.filter((p) => p.cuenta_id === cuentaId && p.estado === 'confirmado').reduce((s, p) => s + p.monto_usd, 0));

export function crearDatosPrueba(): Datos {
  window.addEventListener('storage', (e) => { if (e.key === CLAVE) oyentes.forEach((f) => f()); });
  const cuenta = (l: Local, cid: string) => { const c = l.cuentas.find((x) => x.id === cid); if (!c) throw new Error('Cuenta no encontrada'); return c; };
  return {
    modo: 'prueba',
    async estadoMesa(token) {
      const l = leer(); const m = mesaPorToken(l, token); const c = cuentaAbierta(l, m.id);
      return { mesa: m.numero, zona: l.zonas.find((z) => z.id === m.zona_id)?.nombre ?? '',
        mesonero: l.personal.find((p) => p.user_id === (c?.mesonero_id ?? m.mesonero_id))?.nombre ?? null,
        cuentaId: c?.id ?? null, estadoCuenta: c?.estado ?? null,
        pedidos: c ? l.pedidos.filter((p) => p.cuenta_id === c.id) : [], pagos: c ? l.pagos.filter((p) => p.cuenta_id === c.id) : [],
        consumo: c ? consumoDe(l, c.id) : 0, tasa: l.tasa, agotados: l.agotados };
    },
    async pedir(token, lineas) {
      return cambiar((l) => {
        const m = mesaPorToken(l, token);
        let c = cuentaAbierta(l, m.id);
        if (!c) { c = { id: id(), mesa_id: m.id, nombre: null, zona_id: m.zona_id, mesonero_id: m.mesonero_id, estado: 'abierta', abierta_en: ahora() }; l.cuentas.push(c); }
        if (c.estado === 'por_pagar') c.estado = 'abierta';
        return agregar(l, c.id, lineas);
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
    async reportarPagoMovil(token, montoUsd, referencia, captura) {
      return cambiar((l) => {
        const m = mesaPorToken(l, token); const c = cuentaAbierta(l, m.id);
        if (!c) throw new Error('La mesa no tiene cuenta abierta');
        const pid = id();
        l.pagos.push({ id: pid, cuenta_id: c.id, medio: 'pago_movil', monto_usd: montoUsd, monto_bs: redondear(montoUsd * l.tasa), referencia, captura_path: captura ? captura.name : null, estado: 'por_verificar', creado_en: ahora() });
        c.estado = 'por_pagar';
        return pid;
      });
    },
    async local() { return leer(); },
    async abrirCuentaSuelta(nombre, zonaId) {
      return cambiar((l) => { const cid = id(); l.cuentas.push({ id: cid, mesa_id: null, nombre, zona_id: zonaId, mesonero_id: null, estado: 'abierta', abierta_en: ahora() }); return cid; });
    },
    async abrirCuentaMesa(numero) {
      return cambiar((l) => { const m = l.mesas.find((x) => x.numero === numero); if (!m) throw new Error('No existe la mesa ' + numero);
        const ya = cuentaAbierta(l, m.id); if (ya) return ya.id;
        const cid = id(); l.cuentas.push({ id: cid, mesa_id: m.id, nombre: null, zona_id: m.zona_id, mesonero_id: m.mesonero_id, estado: 'abierta', abierta_en: ahora() }); return cid; });
    },
    async pedirEnCuenta(cid, lineas) { return cambiar((l) => { const c = cuenta(l, cid); if (c.estado === 'cerrada') throw new Error('Cuenta cerrada'); return agregar(l, cid, lineas); }); },
    async avanzarPedido(pid, estado) { cambiar((l) => { const p = l.pedidos.find((x) => x.id === pid); if (p) p.estado = estado; }); },
    async asignarMesa(cid, numero) {
      cambiar((l) => { const m = l.mesas.find((x) => x.numero === numero); if (!m) throw new Error('No existe la mesa ' + numero);
        if (cuentaAbierta(l, m.id)) throw new Error('La mesa ' + numero + ' ya tiene una cuenta abierta');
        const c = cuenta(l, cid); c.mesa_id = m.id; c.zona_id = m.zona_id; c.mesonero_id = c.mesonero_id ?? m.mesonero_id; });
    },
    async registrarPagoEnMesa(cid, medio, montoUsd) {
      cambiar((l) => { cuenta(l, cid).estado = 'por_pagar';
        l.pagos.push({ id: id(), cuenta_id: cid, medio, monto_usd: montoUsd, monto_bs: medio === 'debito' ? redondear(montoUsd * l.tasa) : null, referencia: null, captura_path: null, estado: 'por_verificar', creado_en: ahora() }); });
    },
    async cerrarCuenta(cid) { cambiar((l) => { cuenta(l, cid).estado = 'cerrada'; l.llamadas.filter((x) => x.cuenta_id === cid).forEach((x) => (x.estado = 'atendida')); }); },
    async atenderLlamada(lid) { cambiar((l) => { const x = l.llamadas.find((y) => y.id === lid); if (x) x.estado = 'atendida'; }); },
    async confirmarPago(pid, ok) {
      cambiar((l) => {
        const p = l.pagos.find((x) => x.id === pid); if (!p) return;
        p.estado = ok ? 'confirmado' : 'rechazado';
        const c = l.cuentas.find((x) => x.id === p.cuenta_id);
        if (c) c.estado = ok && pagadoDe(l, c.id) >= totalDe(l, c.id) - 0.009 ? 'cerrada' : 'abierta';
      });
    },
    async mandarTarea(para, texto) { cambiar((l) => { l.tareas.push({ id: id(), para, de: 'p-carla', cuenta_id: null, texto, estado: 'pendiente', creada_en: ahora() }); }); },
    async marcarTarea(tid) { cambiar((l) => { const t = l.tareas.find((x) => x.id === tid); if (t) t.estado = 'hecha'; }); },
    async guardarTasa(bs) { cambiar((l) => { l.tasa = bs; }); },
    async agregarPersona(nombre, rol) { cambiar((l) => { l.personal.push({ user_id: 'p-' + id().slice(0, 8), nombre, rol, activo: true }); }); },
    async activarPersona(uid, activo) { cambiar((l) => { const p = l.personal.find((x) => x.user_id === uid); if (p) p.activo = activo; }); },
    async agregarMesa(numero, zonaId) {
      cambiar((l) => { if (l.mesas.some((m) => m.numero === numero)) throw new Error('Ya existe la mesa ' + numero);
        l.mesas.push({ id: Math.max(0, ...l.mesas.map((m) => m.id)) + 1, numero, zona_id: zonaId, token: 'mesa' + numero, mesonero_id: null }); });
    },
    async asignarMesonero(mesaId, uid) { cambiar((l) => { const m = l.mesas.find((x) => x.id === mesaId); if (m) m.mesonero_id = uid; }); },
    async marcarAgotado(pid, agotado) { cambiar((l) => { l.agotados = agotado ? [...new Set([...l.agotados, pid])] : l.agotados.filter((x) => x !== pid); }); },
    alCambiar(fn) { oyentes.add(fn); return () => oyentes.delete(fn); },
  };
}
