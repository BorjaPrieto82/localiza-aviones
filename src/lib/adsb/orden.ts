import type { Avion } from "./types";

/** Devuelve la lista con el avión `id` movido al primer puesto (resto igual). */
export function destacadoPrimero(lista: Avion[], id?: string): Avion[] {
  if (!id) return lista;
  const i = lista.findIndex((a) => a.id === id);
  if (i <= 0) return lista;
  return [lista[i], ...lista.slice(0, i), ...lista.slice(i + 1)];
}
