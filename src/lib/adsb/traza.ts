/** Un punto de la traza real: tiempo (epoch) y coordenadas. */
export type PuntoTraza = { t: number; lat: number; lon: number };

type Json = Record<string, unknown>;

function num(v: unknown): number | null {
  return typeof v === "number" && Number.isFinite(v) ? v : null;
}

// Máximo de vértices de la línea: submuestreamos trazas largas.
const MAX_PUNTOS = 300;

/**
 * Puntos [t, lat, lon] del trayecto de OpenSky (campo `path`, cada waypoint
 * es [time, lat, lon, baro_altitude, true_track, on_ground]). OpenSky ya
 * devuelve solo el vuelo en curso, desde el despegue.
 */
export function parsearTraza(json: unknown): PuntoTraza[] {
  const path = (json as Json | null)?.path;
  if (!Array.isArray(path)) return [];
  const out: PuntoTraza[] = [];
  for (const p of path) {
    if (!Array.isArray(p)) continue;
    const t = num(p[0]);
    const lat = num(p[1]);
    const lon = num(p[2]);
    if (t === null || lat === null || lon === null) continue;
    out.push({ t, lat, lon });
  }
  return out;
}

/**
 * Recorrido ya realizado como [lat, lon][] listo para una polyline. Submuestrea
 * las trazas largas conservando siempre el último punto (la posición actual).
 */
export function simplificarTraza(puntos: PuntoTraza[]): [number, number][] {
  if (puntos.length === 0) return [];
  if (puntos.length <= MAX_PUNTOS) return puntos.map((p) => [p.lat, p.lon]);
  const paso = Math.ceil(puntos.length / MAX_PUNTOS);
  const out: [number, number][] = [];
  for (let i = 0; i < puntos.length; i += paso) out.push([puntos[i].lat, puntos[i].lon]);
  const ult = puntos[puntos.length - 1];
  const last = out[out.length - 1];
  if (!last || last[0] !== ult.lat || last[1] !== ult.lon) {
    out.push([ult.lat, ult.lon]);
  }
  return out;
}
