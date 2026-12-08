import cartaJson from './carta.json';
import type { Categoria, Estacion, Producto } from './tipos';

// La carta real del local (data/carta.json del prototipo), en la forma de la tabla `productos`.
type Crudo = { id: string; cat: string; name: string; price: number; desc?: string; variants?: { label: string; price: number }[] };
export const categorias: Categoria[] = cartaJson.categorias.map((c) => ({ id: c.id, nombre: c.name, estacion: c.st as Estacion }));
export const productos: Producto[] = (cartaJson.productos as Crudo[]).map((p) => ({
  id: p.id, categoria_id: p.cat, nombre: p.name, descripcion: p.desc, precio_usd: p.price, disponible: true,
  variantes: p.variants?.map((v) => ({ ...v, unidades: /tobo de 10/i.test(v.label) ? 10 : undefined })),
}));
export const producto = (id: string) => productos.find((p) => p.id === id);
export const precioDe = (p: Producto, variante?: string) => p.variantes?.find((v) => v.label === variante)?.price ?? p.precio_usd;
