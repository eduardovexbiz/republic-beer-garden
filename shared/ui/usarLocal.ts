import { useEffect, useState } from 'preact/hooks';
import { datos } from '../datos';
import type { Local } from '../tipos';

/** Estado del local en vivo para los paneles del personal. */
export function usarLocal(): Local | null {
  const [local, setLocal] = useState<Local | null>(null);
  useEffect(() => { const cargar = () => datos.local().then(setLocal); cargar(); return datos.alCambiar(cargar); }, []);
  return local;
}
export const nombreCuenta = (l: Local, c: Local['cuentas'][number]) => c.nombre ?? 'Mesa ' + (l.mesas.find((m) => m.id === c.mesa_id)?.numero ?? '?');
