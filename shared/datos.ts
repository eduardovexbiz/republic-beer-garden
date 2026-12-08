import type { Local, LineaPedida, Llamada, EstadoMesa, EstadoPedido, Rol } from './tipos';
import { crearDatosPrueba } from './datos-prueba';
import { crearDatosSupabase } from './datos-supabase';

/** Lo mismo que las funciones RPC de supabase/migrations. Las dos implementaciones cumplen esta interfaz. */
export interface Datos {
  modo: 'prueba' | 'supabase';
  // Cliente (sin sesión: todo con el código del QR)
  estadoMesa(token: string): Promise<EstadoMesa>;
  pedir(token: string, lineas: LineaPedida[]): Promise<string>;
  llamar(token: string, motivo?: Llamada['motivo'], detalle?: string): Promise<void>;
  reportarPagoMovil(token: string, montoUsd: number, referencia: string, captura?: File | null): Promise<string>;
  // Personal (con sesión)
  local(): Promise<Local>;
  abrirCuentaSuelta(nombre: string, zonaId: number | null): Promise<string>;
  abrirCuentaMesa(mesaNumero: number): Promise<string>;
  pedirEnCuenta(cuentaId: string, lineas: LineaPedida[]): Promise<string>;
  avanzarPedido(pedidoId: string, estado: EstadoPedido): Promise<void>;
  asignarMesa(cuentaId: string, mesaNumero: number): Promise<void>;
  registrarPagoEnMesa(cuentaId: string, medio: 'debito' | 'usd_efectivo', montoUsd: number): Promise<void>;
  cerrarCuenta(cuentaId: string): Promise<void>;
  // Admin
  guardarTasa(bs: number): Promise<void>;
  agregarPersona(nombre: string, rol: Rol, correo?: string): Promise<void>;
  activarPersona(userId: string, activo: boolean): Promise<void>;
  agregarMesa(numero: number, zonaId: number): Promise<void>;
  asignarMesonero(mesaId: number, userId: string | null): Promise<void>;
  marcarAgotado(productoId: string, agotado: boolean): Promise<void>;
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
