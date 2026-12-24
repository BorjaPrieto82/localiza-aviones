import { distanciaKm, type LatLon } from "./geo";
import type { AdsbAircraft, Avion } from "./types";

function norma360(g: number): number {
  return ((g % 360) + 360) % 360;
}

/** Convierte un avión crudo de adsb.lol en `Avion`; null si no tiene posición. */
export function normalizarAvion(
  ac: AdsbAircraft,
  centro?: LatLon | null,
): Avion | null {
  if (typeof ac.lat !== "number" || typeof ac.lon !== "number") return null;

  const enTierra = ac.alt_baro === "ground";
  const altitudFt = typeof ac.alt_baro === "number" ? ac.alt_baro : null;
  const rumboCrudo =
    typeof ac.track === "number"
      ? ac.track
      : typeof ac.true_heading === "number"
        ? ac.true_heading
        : typeof ac.mag_heading === "number"
          ? ac.mag_heading
          : null;
  const callsign = (ac.flight ?? "").trim();
  const matricula = (ac.r ?? "").trim() || null;

  const avion: Avion = {
    id: ac.hex || callsign || `${ac.lat},${ac.lon}`,
    callsign: callsign || matricula || "—",
    matricula,
    modelo: (ac.t ?? "").trim() || null,
    lat: ac.lat,
    lon: ac.lon,
    altitudFt,
    enTierra,
    velocidadKt: typeof ac.gs === "number" ? Math.round(ac.gs) : null,
    rumbo: rumboCrudo === null ? null : Math.round(norma360(rumboCrudo)),
  };

  if (centro) {
    avion.distanciaKm =
      Math.round(distanciaKm(centro, { lat: ac.lat, lon: ac.lon }) * 10) / 10;
  }
  return avion;
}

/** Normaliza, descarta sin posición, deduplica por id y ordena por cercanía. */
export function normalizarLista(
  acs: AdsbAircraft[],
  centro?: LatLon | null,
): Avion[] {
  const vistos = new Set<string>();
  const lista = acs
    .map((a) => normalizarAvion(a, centro))
    .filter((a): a is Avion => a !== null)
    .filter((a) => {
      if (vistos.has(a.id)) return false;
      vistos.add(a.id);
      return true;
    });
  if (centro) {
    lista.sort(
      (a, b) => (a.distanciaKm ?? Infinity) - (b.distanciaKm ?? Infinity),
    );
  }
  return lista;
}
