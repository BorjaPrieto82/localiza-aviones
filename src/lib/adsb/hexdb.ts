import type { Aeropuerto } from "./types";

type Json = Record<string, unknown>;

function str(v: unknown): string | null {
  return typeof v === "string" && v.trim() !== "" ? v : null;
}
function num(v: unknown): number | null {
  return typeof v === "number" && Number.isFinite(v) ? v : null;
}

/**
 * Lista de aeropuertos (códigos ICAO) de la respuesta de hexdb (/route).
 * "EGSH-GCTS" -> ["EGSH", "GCTS"]. Devuelve null si no hay al menos origen y
 * destino.
 */
export function parsearHexRuta(json: unknown): string[] | null {
  const ruta = str((json as Json | null)?.route);
  if (!ruta) return null;
  const codigos = ruta
    .split("-")
    .map((c) => c.trim().toUpperCase())
    .filter((c) => c !== "");
  return codigos.length >= 2 ? codigos : null;
}

/** Quita el sufijo "… Airport" del nombre para quedarnos con la ciudad. */
function ciudadDeNombre(nombre: string): string {
  return nombre
    .replace(/\s+(International|Intl\.?|Regional|Municipal)?\s*Airport$/i, "")
    .trim();
}

/** Aeropuerto a partir de la respuesta de hexdb (/airport/icao). */
export function parsearHexAeropuerto(json: unknown): Aeropuerto | null {
  if (!json || typeof json !== "object") return null;
  const o = json as Json;
  const nombre = str(o.airport);
  const icao = str(o.icao);
  if (!nombre && !icao) return null;
  return {
    iata: str(o.iata),
    icao,
    nombre,
    ciudad: nombre ? ciudadDeNombre(nombre) : null,
    pais: str(o.country_code),
    lat: num(o.latitude),
    lon: num(o.longitude),
  };
}
