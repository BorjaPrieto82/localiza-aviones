import { pedir, pedirJson } from "./cliente";
import type { LatLon } from "./geo";
import { normalizarLista } from "./normalize";
import { parsearAvion, parsearRuta } from "./ruta";
import {
  PROXY_URL,
  type TipoVuelo,
  urlAvion,
  urlPunto,
  urlRuta,
  urlVuelo,
} from "./proxy";
import type { Avion, DatosAvion, RutaVuelo } from "./types";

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

/** Datos en vivo de un avión por su hex ICAO (lista vacía si no está en el aire). */
export async function cargarPorHex(opts: {
  hex: string;
  base?: string;
  fetchImpl?: FetchImpl;
}): Promise<Avion[]> {
  if (!opts.hex.trim()) return [];
  const base = opts.base ?? PROXY_URL;
  const ac = await pedir(urlVuelo(base, "hex", opts.hex), {
    fetchImpl: opts.fetchImpl,
  });
  return normalizarLista(ac, null);
}

/** Compañía y ruta origen→destino de un callsign (null si no se conoce). */
export async function cargarRuta(opts: {
  callsign: string;
  base?: string;
  fetchImpl?: FetchImpl;
}): Promise<RutaVuelo | null> {
  if (!opts.callsign.trim()) return null;
  const base = opts.base ?? PROXY_URL;
  const json = await pedirJson(urlRuta(base, opts.callsign), {
    fetchImpl: opts.fetchImpl,
  });
  return parsearRuta(json);
}

/** Modelo, dueño y foto del avión por matrícula o hex (null si no se conoce). */
export async function cargarAvion(opts: {
  id: string;
  base?: string;
  fetchImpl?: FetchImpl;
}): Promise<DatosAvion | null> {
  if (!opts.id.trim()) return null;
  const base = opts.base ?? PROXY_URL;
  const json = await pedirJson(urlAvion(base, opts.id), {
    fetchImpl: opts.fetchImpl,
  });
  return parsearAvion(json);
}
