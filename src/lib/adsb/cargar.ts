import { pedir, pedirJson } from "./cliente";
import type { LatLon } from "./geo";
import { parsearHexAeropuerto, parsearHexRuta } from "./hexdb";
import { normalizarLista } from "./normalize";
import { parsearAvion, parsearRuta } from "./ruta";
import { parsearTraza, simplificarTraza } from "./traza";
import {
  type PosAvion,
  type RutaElegida,
  elegirRuta,
} from "./rutaFiable";
import {
  PROXY_URL,
  type TipoVuelo,
  urlAvion,
  urlHexAeropuerto,
  urlHexRuta,
  urlPunto,
  urlRuta,
  urlTraza,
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

/**
 * Ruta más fiable de un vuelo cruzando hexdb y adsbdb y validándola con el
 * rumbo real del avión. Devuelve la ruta elegida y si está confirmada, o null
 * si ninguna fuente da una ruta usable.
 */
export async function cargarRutaFiable(opts: {
  callsign: string;
  avion: PosAvion;
  base?: string;
  fetchImpl?: FetchImpl;
}): Promise<RutaElegida | null> {
  if (!opts.callsign.trim()) return null;
  const base = opts.base ?? PROXY_URL;
  const f = opts.fetchImpl;

  const [hexJson, adsbdbJson] = await Promise.all([
    pedirJson(urlHexRuta(base, opts.callsign), { fetchImpl: f }),
    pedirJson(urlRuta(base, opts.callsign), { fetchImpl: f }),
  ]);

  const adsbdbRuta = parsearRuta(adsbdbJson);

  // hexdb solo da códigos ICAO: hay que resolver cada aeropuerto a coordenadas.
  let hexRuta: RutaVuelo | null = null;
  const icaos = parsearHexRuta(hexJson);
  if (icaos) {
    const [oJson, dJson] = await Promise.all([
      pedirJson(urlHexAeropuerto(base, icaos[0]), { fetchImpl: f }),
      pedirJson(urlHexAeropuerto(base, icaos[icaos.length - 1]), {
        fetchImpl: f,
      }),
    ]);
    const origen = parsearHexAeropuerto(oJson);
    const destino = parsearHexAeropuerto(dJson);
    if (origen && destino) {
      hexRuta = { compania: null, companiaIcao: null, origen, destino };
    }
  }

  return elegirRuta(hexRuta, adsbdbRuta, opts.avion);
}

/**
 * Recorrido ya realizado del vuelo en curso (traza real), como [lat, lon][].
 * Vacío si no hay traza para ese hex.
 */
export async function cargarTraza(opts: {
  hex: string;
  base?: string;
  fetchImpl?: FetchImpl;
}): Promise<[number, number][]> {
  if (!opts.hex.trim()) return [];
  const base = opts.base ?? PROXY_URL;
  const json = await pedirJson(urlTraza(base, opts.hex), {
    fetchImpl: opts.fetchImpl,
  });
  return simplificarTraza(parsearTraza(json));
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
