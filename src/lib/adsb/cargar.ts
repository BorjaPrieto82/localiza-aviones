import { pedir } from "./cliente";
import type { LatLon } from "./geo";
import { normalizarLista } from "./normalize";
import { PROXY_URL, type TipoVuelo, urlPunto, urlVuelo } from "./proxy";
import type { Avion } from "./types";

type FetchImpl = typeof fetch;

/** Aviones volando ahora alrededor de un punto, ordenados por cercanía. */
export async function cargarAviones(opts: {
  centro: LatLon;
  distNm: number;
  base?: string;
  fetchImpl?: FetchImpl;
}): Promise<Avion[]> {
  const base = opts.base ?? PROXY_URL;
  const url = urlPunto(base, {
    lat: opts.centro.lat,
    lon: opts.centro.lon,
    distNm: opts.distNm,
  });
  const ac = await pedir(url, { fetchImpl: opts.fetchImpl });
  return normalizarLista(ac, opts.centro);
}

/**
 * Busca un vuelo por lo que escriba el usuario. Si lleva guion se prueba antes
 * como matrícula (EC-NIK); si no, como callsign (RYR89G8). Devuelve [] si ese
 * avión no está en el aire ahora.
 */
export async function buscarVuelo(opts: {
  valor: string;
  base?: string;
  fetchImpl?: FetchImpl;
}): Promise<Avion[]> {
  const base = opts.base ?? PROXY_URL;
  const v = opts.valor.trim().toUpperCase().replace(/\s+/g, "");
  if (!v) return [];
  const tipos: TipoVuelo[] = v.includes("-")
    ? ["reg", "callsign"]
    : ["callsign", "reg"];
  for (const tipo of tipos) {
    const ac = await pedir(urlVuelo(base, tipo, v), {
      fetchImpl: opts.fetchImpl,
    });
    const lista = normalizarLista(ac, null);
    if (lista.length > 0) return lista;
  }
  return [];
}
