/** Un punto de la traza real: segundos relativos y coordenadas. */
export type PuntoTraza = { t: number; lat: number; lon: number };

type Json = Record<string, unknown>;

function num(v: unknown): number | null {
  return typeof v === "number" && Number.isFinite(v) ? v : null;
}

// Un hueco temporal mayor que esto separa dos vuelos (parada en tierra); nos
// quedamos solo con el tramo posterior = el vuelo en curso.
const GAP_SEG = 20 * 60;
// Máximo de vértices de la línea: submuestreamos trazas largas.
const MAX_PUNTOS = 300;

/** Puntos [t, lat, lon] de la traza de adsb.lol (trace_full). */
export function parsearTraza(json: unknown): PuntoTraza[] {
  const tr = (json as Json | null)?.trace;
  if (!Array.isArray(tr)) return [];
  const out: PuntoTraza[] = [];
  for (const p of tr) {
    if (!Array.isArray(p)) continue;
    const t = num(p[0]);
    const lat = num(p[1]);
    const lon = num(p[2]);
    if (t === null || lat === null || lon === null) continue;
    out.push({ t, lat, lon });
  }
  return out;
}

function submuestrear(tramo: PuntoTraza[], max: number): [number, number][] {
  if (tramo.length <= max) return tramo.map((p) => [p.lat, p.lon]);
  const paso = Math.ceil(tramo.length / max);
  const out: [number, number][] = [];
  for (let i = 0; i < tramo.length; i += paso) out.push([tramo[i].lat, tramo[i].lon]);
  const ult = tramo[tramo.length - 1];
  const last = out[out.length - 1];
  if (!last || last[0] !== ult.lat || last[1] !== ult.lon) {
    out.push([ult.lat, ult.lon]);
  }
  return out;
}

/**
 * Recorrido realizado del vuelo en curso: los puntos tras el último hueco
 * largo (parada en tierra), como [lat, lon] listos para una polyline.
 */
export function tramoActual(
  puntos: PuntoTraza[],
  gapSeg = GAP_SEG,
): [number, number][] {
  if (puntos.length === 0) return [];
  let inicio = 0;
  for (let i = 1; i < puntos.length; i++) {
    if (puntos[i].t - puntos[i - 1].t > gapSeg) inicio = i;
  }
  return submuestrear(puntos.slice(inicio), MAX_PUNTOS);
}
