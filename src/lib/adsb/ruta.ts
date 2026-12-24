import type { Aeropuerto, DatosAvion, RutaVuelo } from "./types";

type Json = Record<string, unknown>;

function str(v: unknown): string | null {
  return typeof v === "string" && v.trim() !== "" ? v : null;
}
function num(v: unknown): number | null {
  return typeof v === "number" && Number.isFinite(v) ? v : null;
}

function aeropuerto(a: unknown): Aeropuerto | null {
  if (!a || typeof a !== "object") return null;
  const o = a as Json;
  return {
    iata: str(o.iata_code),
    icao: str(o.icao_code),
    nombre: str(o.name),
    ciudad: str(o.municipality),
    pais: str(o.country_name),
    lat: num(o.latitude),
    lon: num(o.longitude),
  };
}

/** Extrae compañía y ruta de la respuesta de adsbdb (/callsign). */
export function parsearRuta(json: unknown): RutaVuelo | null {
  const resp = (json as Json | null)?.response;
  if (!resp || typeof resp !== "object") return null;
  const fr = (resp as Json).flightroute;
  if (!fr || typeof fr !== "object") return null;
  const f = fr as Json;
  const airline = (f.airline as Json | undefined) ?? {};
  return {
    compania: str(airline.name),
    companiaIcao: str(airline.icao),
    origen: aeropuerto(f.origin),
    destino: aeropuerto(f.destination),
  };
}

/** Extrae modelo, dueño y foto de la respuesta de adsbdb (/aircraft). */
export function parsearAvion(json: unknown): DatosAvion | null {
  const resp = (json as Json | null)?.response;
  if (!resp || typeof resp !== "object") return null;
  const ac = (resp as Json).aircraft;
  if (!ac || typeof ac !== "object") return null;
  const a = ac as Json;
  return {
    modelo: str(a.type),
    fabricante: str(a.manufacturer),
    propietario: str(a.registered_owner),
    foto: str(a.url_photo_thumbnail) ?? str(a.url_photo),
  };
}
