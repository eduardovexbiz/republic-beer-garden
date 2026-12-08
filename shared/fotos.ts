// Fotos de referencia del prototipo (Unsplash, ver prototipo/docs/FOTOS.md). No son de los platos del local.
import type { Producto } from './tipos';
const CATEGORIA: Record<string, string | null> = {
  promos: null, combos: 'combo', parrillas: 'parrilla', clubhouse: 'club', burgership: 'hamburguesa', hamburguesas: 'hamburguesa',
  snacks: 'alitas', ensaladas: 'ensalada', pizzas: 'pizza', calzone: 'calzone', cerveza: 'cerveza', bebidas: null,
  whiskey: 'whisky', rones: 'ron', vinos: 'vino', descorche: null,
};
const PRODUCTO: Record<string, string> = {
  'hamburguesas-davidson-burger': 'hamburguesa-gourmet', 'hamburguesas-victoria-s-burger': 'hamburguesa-gourmet',
  'snacks-dedos-de-mozzarella': 'tequenos', 'snacks-racion-de-tequenos': 'tequenos', 'snacks-racion-papas-fritas': 'papas',
  'snacks-papas-fritas-con-queso-y-tocineta': 'papas', 'combos-combo-3': 'club', 'combos-combo-6': 'parrilla',
  'bebidas-breeze-ice-vodka': 'mojito', 'bebidas-trago-de-whisky-8-anos': 'whisky', 'bebidas-trago-de-whisky-12-anos': 'whisky',
  'bebidas-trago-de-ron': 'ron', 'bebidas-trago-de-ron-premium': 'ron',
};
const PROMO_DIA = ['hamburguesa', 'calzone', 'pizza', 'pizza', 'alitas', 'mojito', 'cerveza'];
export function fotoDe(p: Producto & { day?: number }, chica = true): string | null {
  const k = PRODUCTO[p.id] ?? (p.categoria_id === 'promos' && p.day != null ? PROMO_DIA[p.day] : CATEGORIA[p.categoria_id] ?? null);
  return k ? `/img/${k}${chica ? '-480' : ''}.webp` : null;
}
export const FOTO_HERO = '/img/hero.webp';
