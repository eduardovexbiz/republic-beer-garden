// Tipos que reflejan supabase/migrations (mismos nombres de columnas).
export type Estacion = 'Cocina' | 'Parrilla' | 'Pizzas' | 'Barra';
export type Rol = 'mesonero' | 'caja' | 'admin';

export interface Zona { id: number; nombre: string }
export interface Mesa { id: number; numero: number; zona_id: number; token: string; mesonero_id: string | null }
export interface Personal { user_id: string; nombre: string; rol: Rol; activo: boolean }

export interface Variante { label: string; price: number; unidades?: number }
export interface Producto { id: string; categoria_id: string; nombre: string; descripcion?: string; precio_usd: number; variantes?: Variante[]; disponible: boolean }
export interface Categoria { id: string; nombre: string; estacion: Estacion }

export type EstadoCuenta = 'abierta' | 'por_pagar' | 'cerrada';
export interface Cuenta { id: string; mesa_id: number | null; nombre: string | null; zona_id: number | null; mesonero_id: string | null; estado: EstadoCuenta; abierta_en: string }

export type EstadoPedido = 'enviado' | 'preparando' | 'listo' | 'entregado' | 'cancelado';
export interface Linea { producto_id: string; nombre: string; variante: string | null; cantidad: number; precio_unit_usd: number; nota: string | null; estacion: Estacion }
export interface Pedido { id: string; cuenta_id: string; numero: number; estado: EstadoPedido; creado_en: string; lineas: Linea[] }

export interface Llamada { id: string; mesa_id: number | null; cuenta_id: string | null; motivo: 'mesonero' | 'cuenta' | 'punto_de_venta'; detalle: string | null; estado: 'pendiente' | 'atendida'; creada_en: string }
export interface Tarea { id: string; para: string; de: string | null; cuenta_id: string | null; texto: string; estado: 'pendiente' | 'vista' | 'hecha'; creada_en: string }
export interface Pago { id: string; cuenta_id: string; medio: 'pago_movil' | 'debito' | 'usd_efectivo'; monto_usd: number; monto_bs: number | null; referencia: string | null; captura_path: string | null; estado: 'por_verificar' | 'confirmado' | 'rechazado'; creado_en: string }

/** Lo que el teléfono manda al pedir: el precio NO va, lo pone el servidor. */
export interface LineaPedida { producto_id: string; variante?: string; cantidad: number; nota?: string }

/** Foto completa que ven los paneles del personal. */
export interface Local { zonas: Zona[]; mesas: Mesa[]; personal: Personal[]; cuentas: Cuenta[]; pedidos: Pedido[]; llamadas: Llamada[]; tareas: Tarea[]; pagos: Pago[]; tasa: number; agotados: string[] }

/** Lo que ve el cliente de su mesa. */
export interface EstadoMesa { mesa: number; zona: string; mesonero: string | null; cuentaId: string | null; estadoCuenta: EstadoCuenta | null; pedidos: Pedido[]; pagos: Pago[]; consumo: number; tasa: number; agotados: string[] }
