// Implementación real: llama las funciones RPC de supabase/migrations y escucha Realtime.
// Se activa sola cuando existen VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY.
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Datos } from './datos';
import type { Local, Pedido } from './tipos';

export let supabase: SupabaseClient | null = null;

export function crearDatosSupabase(url: string, key: string): Datos {
  const sb = (supabase = createClient(url, key));
  const ok = <T>(r: { data: T; error: { message: string } | null }) => { if (r.error) throw new Error(r.error.message); return r.data; };
  const ahora = () => new Date().toISOString();
  return {
    modo: 'supabase',
    async estadoMesa(token) {
      const [e, ag] = await Promise.all([sb.rpc('cliente_estado', { p_token: token }), sb.from('productos').select('id').eq('disponible', false)]);
      const r = ok(e) as any; const c = r.cuenta;
      return { mesa: r.mesa, zona: r.zona ?? '', mesonero: r.mesonero ?? null, cuentaId: c?.id ?? null, estadoCuenta: c?.estado ?? null,
        pedidos: (c?.pedidos ?? []).map((p: any) => ({ ...p, cuenta_id: c.id, lineas: p.lineas ?? [] })) as Pedido[],
        pagos: c?.pagos ?? [], consumo: Number(c?.totales?.consumo_usd ?? 0), tasa: Number(r.tasa ?? 0),
        agotados: (ok(ag) ?? []).map((x: { id: string }) => x.id) };
    },
    async pedir(token, lineas) { return ok(await sb.rpc('cliente_pedir', { p_token: token, p_lineas: lineas })) as string; },
    async llamar(token, motivo = 'mesonero', detalle) { ok(await sb.rpc('cliente_llamar', { p_token: token, p_motivo: motivo, p_detalle: detalle ?? null })); },
    async reportarPagoMovil(token, montoUsd, referencia, captura) {
      let ruta: string | null = null;
      if (captura) {
        ruta = `${crypto.randomUUID()}.${(captura.name.split('.').pop() || 'jpg').toLowerCase()}`;
        ok(await sb.storage.from('comprobantes').upload(ruta, captura));
      }
      return ok(await sb.rpc('cliente_reportar_pago_movil', { p_token: token, p_monto_usd: montoUsd, p_referencia: referencia, p_banco: null, p_telefono: null, p_captura_path: ruta })) as string;
    },
    async local() {
      const [zonas, mesas, personal, cuentas, pedidos, llamadas, tareas, pagos, tasa, agotados] = await Promise.all([
        sb.from('zonas').select('*'), sb.from('mesas').select('*').order('numero'), sb.from('personal').select('*'),
        sb.from('cuentas').select('*').neq('estado', 'cerrada'), sb.from('pedidos').select('*, lineas:pedido_lineas(*)'),
        sb.from('llamadas').select('*').eq('estado', 'pendiente'), sb.from('tareas').select('*').neq('estado', 'hecha'),
        sb.from('pagos').select('*'), sb.from('tasas').select('bs_por_usd').order('fecha', { ascending: false }).limit(1),
        sb.from('productos').select('id').eq('disponible', false),
      ]);
      return { zonas: ok(zonas), mesas: ok(mesas), personal: ok(personal), cuentas: ok(cuentas), pedidos: ok(pedidos), llamadas: ok(llamadas),
        tareas: ok(tareas), pagos: ok(pagos), tasa: Number(ok(tasa)?.[0]?.bs_por_usd ?? 0), agotados: (ok(agotados) ?? []).map((x: { id: string }) => x.id) } as Local;
    },
    async abrirCuentaSuelta(nombre, zonaId) { return ok(await sb.rpc('personal_abrir_cuenta', { p_nombre: nombre, p_zona_id: zonaId })) as string; },
    async abrirCuentaMesa(numero) { return ok(await sb.rpc('personal_abrir_cuenta', { p_mesa_numero: numero })) as string; },
    async pedirEnCuenta(cuenta, lineas) { return ok(await sb.rpc('personal_pedir', { p_cuenta: cuenta, p_lineas: lineas })) as string; },
    async avanzarPedido(id, estado) { ok(await sb.from('pedidos').update({ estado, actualizado_en: ahora() }).eq('id', id)); },
    async asignarMesa(cuenta, numero) { ok(await sb.rpc('personal_asignar_mesa', { p_cuenta: cuenta, p_mesa_numero: numero })); },
    async registrarPagoEnMesa(cuenta, medio, monto) { ok(await sb.rpc('personal_registrar_pago', { p_cuenta: cuenta, p_medio: medio, p_monto_usd: monto })); },
    async cerrarCuenta(id) { ok(await sb.from('cuentas').update({ estado: 'cerrada', cerrada_en: ahora() }).eq('id', id)); },
    async atenderLlamada(id) { ok(await sb.from('llamadas').update({ estado: 'atendida', atendida_en: ahora() }).eq('id', id)); },
    async confirmarPago(id, aprobado) {
      const u = (await sb.auth.getUser()).data.user;
      ok(await sb.from('pagos').update({ estado: aprobado ? 'confirmado' : 'rechazado', verificado_por: u?.id, verificado_en: ahora() }).eq('id', id));
    },
    async mandarTarea(para, texto) { const u = (await sb.auth.getUser()).data.user; ok(await sb.from('tareas').insert({ para, de: u?.id, texto })); },
    async marcarTarea(id) { ok(await sb.from('tareas').update({ estado: 'hecha', hecha_en: ahora() }).eq('id', id)); },
    async guardarTasa(bs) { ok(await sb.from('tasas').upsert({ fecha: new Date().toLocaleDateString('en-CA', { timeZone: 'America/Caracas' }), bs_por_usd: bs })); },
    async agregarPersona(nombre, rol, correo) {
      const clave = crypto.randomUUID().slice(0, 12);
      const r = await sb.functions.invoke('crear-personal', { body: { nombre, rol, correo, clave } });
      if (r.error) throw new Error(r.error.message);
      alertaClave(correo ?? '', clave);
    },
    async activarPersona(uid, activo) { ok(await sb.from('personal').update({ activo }).eq('user_id', uid)); },
    async agregarMesa(numero, zona) { ok(await sb.from('mesas').insert({ numero, zona_id: zona })); },
    async asignarMesonero(mesa, uid) { ok(await sb.from('mesas').update({ mesonero_id: uid }).eq('id', mesa)); },
    async marcarAgotado(pid, agotado) { ok(await sb.from('productos').update({ disponible: !agotado }).eq('id', pid)); },
    alCambiar(fn) {
      const canal = sb.channel('local').on('postgres_changes', { event: '*', schema: 'public' }, () => fn()).subscribe();
      return () => { sb.removeChannel(canal); };
    },
  };
}

/** La clave temporal se muestra una sola vez al admin para que se la pase a la persona. */
let mostrarClave: (correo: string, clave: string) => void = () => {};
export const alAlertarClave = (fn: typeof mostrarClave) => { mostrarClave = fn; };
const alertaClave = (correo: string, clave: string) => mostrarClave(correo, clave);
