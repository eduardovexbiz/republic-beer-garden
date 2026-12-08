// Implementación real: llama las funciones RPC de supabase/migrations y escucha Realtime.
// Se activa sola cuando existen VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY.
import { createClient } from '@supabase/supabase-js';
import type { Datos } from './datos';
import type { Local } from './tipos';

export function crearDatosSupabase(url: string, key: string): Datos {
  const sb = createClient(url, key);
  const ok = <T>(r: { data: T; error: { message: string } | null }) => { if (r.error) throw new Error(r.error.message); return r.data; };
  return {
    modo: 'supabase',
    async estadoMesa(token) {
      const e = ok(await sb.rpc('cliente_estado', { p_token: token })) as any;
      const c = e.cuenta;
      return { mesa: e.mesa, zona: '', cuentaId: c?.id ?? null,
        pedidos: (c?.pedidos ?? []).map((p: any) => ({ ...p, cuenta_id: c.id, lineas: p.lineas ?? [] })), consumo: Number(c?.totales?.consumo_usd ?? 0) };
    },
    async pedir(token, lineas) { return ok(await sb.rpc('cliente_pedir', { p_token: token, p_lineas: lineas })) as string; },
    async llamar(token, motivo = 'mesonero', detalle) { ok(await sb.rpc('cliente_llamar', { p_token: token, p_motivo: motivo, p_detalle: detalle ?? null })); },
    async reportarPagoMovil(token, montoUsd, referencia) {
      return ok(await sb.rpc('cliente_reportar_pago_movil', { p_token: token, p_monto_usd: montoUsd, p_referencia: referencia, p_banco: null, p_telefono: null })) as string;
    },
    async local() {
      const [zonas, mesas, personal, cuentas, pedidos, llamadas, tareas, pagos, tasa] = await Promise.all([
        sb.from('zonas').select('*'), sb.from('mesas').select('*'), sb.from('personal').select('*'),
        sb.from('cuentas').select('*').neq('estado', 'cerrada'), sb.from('pedidos').select('*, lineas:pedido_lineas(*)'),
        sb.from('llamadas').select('*').eq('estado', 'pendiente'), sb.from('tareas').select('*').neq('estado', 'hecha'),
        sb.from('pagos').select('*'), sb.from('tasas').select('bs_por_usd').order('fecha', { ascending: false }).limit(1),
      ]);
      return { zonas: ok(zonas), mesas: ok(mesas), personal: ok(personal), cuentas: ok(cuentas), pedidos: ok(pedidos), llamadas: ok(llamadas),
        tareas: ok(tareas), pagos: ok(pagos), tasa: Number(ok(tasa)?.[0]?.bs_por_usd ?? 0) } as Local;
    },
    async abrirCuentaSuelta(nombre, zonaId) { return ok(await sb.rpc('personal_abrir_cuenta', { p_nombre: nombre, p_zona_id: zonaId })) as string; },
    async atenderLlamada(id) { ok(await sb.from('llamadas').update({ estado: 'atendida', atendida_en: new Date().toISOString() }).eq('id', id)); },
    async confirmarPago(id, aprobado) { ok(await sb.from('pagos').update({ estado: aprobado ? 'confirmado' : 'rechazado', verificado_en: new Date().toISOString() }).eq('id', id)); },
    async mandarTarea(para, texto) { const u = (await sb.auth.getUser()).data.user; ok(await sb.from('tareas').insert({ para, de: u?.id, texto })); },
    async marcarTarea(id) { ok(await sb.from('tareas').update({ estado: 'hecha', hecha_en: new Date().toISOString() }).eq('id', id)); },
    alCambiar(fn) {
      const canal = sb.channel('local').on('postgres_changes', { event: '*', schema: 'public' }, () => fn()).subscribe();
      return () => { sb.removeChannel(canal); };
    },
  };
}
