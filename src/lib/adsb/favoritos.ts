import type { Fav } from "./types";

const CLAVE = "aviones:favoritos";

function almacen(): Storage | null {
  try {
    return typeof window !== "undefined" ? window.localStorage : null;
  } catch {
    return null;
  }
}

/** Lee los favoritos guardados (persisten entre sesiones del navegador). */
export function leerFavoritos(s?: Storage | null): Fav[] {
  const st = s ?? almacen();
  if (!st) return [];
  try {
    const raw = st.getItem(CLAVE);
    const arr = raw ? JSON.parse(raw) : [];
    return Array.isArray(arr)
      ? arr.filter(
          (f): f is Fav =>
            f && typeof f.hex === "string" && typeof f.callsign === "string",
        )
      : [];
  } catch {
    return [];
  }
}

export function guardarFavoritos(favs: Fav[], s?: Storage | null): void {
  const st = s ?? almacen();
  if (!st) return;
  try {
    st.setItem(CLAVE, JSON.stringify(favs));
  } catch {
    // almacenamiento lleno o bloqueado: se ignora
  }
}

export function esFavorito(hex: string, favs: Fav[]): boolean {
  return favs.some((f) => f.hex === hex);
}

/** Devuelve la lista con el favorito añadido o quitado (según estuviera). */
export function alternarFavorito(fav: Fav, favs: Fav[]): Fav[] {
  return esFavorito(fav.hex, favs)
    ? favs.filter((f) => f.hex !== fav.hex)
    : [...favs, fav];
}
