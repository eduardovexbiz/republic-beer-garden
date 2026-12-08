import type { Local, LineaPedida, Llamada } from './tipos';
import { crearDatosPrueba } from './datos-prueba';
import { crearDatosSupabase } from './datos-supabase';

/** Lo mismo que las funciones RPC de supabase/migrations. Las dos implementaciones cumplen esta interfaz. */
export interface Datos {
  modo: 'prueba' | 'supabase';
  // Cliente (sin sesión: todo con el código del QR)
  estadoMesa(token: string): Promise<{ mesa: number; zona: string; cuentaId: string | null; pedidos: Local['pedidos']; consumo: number }>;
  pedir(token: string, lineas: LineaPedida[]): Promise<string>;
  llamar(token: string, motivo?: Llamada['motivo'], detalle?: string): Promise<void>;
  reportarPagoMovil(token: string, montoUsd: number, referencia: string): Promise<string>;
  // Personal (con sesión)
  local(): Promise<Local>;
  abrirCuentaSuelta(nombre: string, zonaId: number | null): Promise<string>;
  atenderLlamada(id: string): Promise<void>;
  confirmarPago(id: string, ok: boolean): Promise<void>;
  mandarTarea(para: string, texto: string): Promise<void>;
  marcarTarea(id: string): Promise<void>;
  /** Avisa cuando algo cambia (Realtime en Supabase; otras pestañas en modo prueba). Devuelve cómo dejar de escuchar. */
  alCambiar(fn: () => void): () => void;
}

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
export const datos: Datos = url && key ? crearDatosSupabase(url, key) : crearDatosPrueba();
