import { distanciaKm, type LatLon } from "./geo";
import type { Aeropuerto, Progreso } from "./types";

/**
 * Progreso estimado del vuelo. La fracción recorrida es robusta a desvíos:
 * recorrido / (recorrido + restante). Los tiempos asumen velocidad constante
 * (son una estimación, no horarios reales).
 */
export function calcularProgreso(
  origen: Aeropuerto | null,
  destino: Aeropuerto | null,
  actual: LatLon,
  gsKt: number | null,
): Progreso | null {
  if (!origen || !destino) return null;
  if (
    origen.lat == null ||
    origen.lon == null ||
    destino.lat == null ||
    destino.lon == null
  ) {
    return null;
  }
  const o = { lat: origen.lat, lon: origen.lon };
  const d = { lat: destino.lat, lon: destino.lon };
  const distTotalKm = distanciaKm(o, d);
  const recorrida = distanciaKm(o, actual);
  const restante = distanciaKm(actual, d);
  const suma = recorrida + restante;
  const fraccion = suma > 0 ? Math.min(1, Math.max(0, recorrida / suma)) : 0;
  const kmh = gsKt && gsKt > 0 ? gsKt * 1.852 : null;
  return {
    fraccion,
    distTotalKm: Math.round(distTotalKm),
    distRestanteKm: Math.round(restante),
    minTranscurridos: kmh ? Math.round((recorrida / kmh) * 60) : null,
    minRestantes: kmh ? Math.round((restante / kmh) * 60) : null,
  };
}

/** Formatea minutos como "2 h 15 min" o "40 min". */
export function formatoDuracion(min: number | null): string {
  if (min == null) return "—";
  const h = Math.floor(min / 60);
  const m = min % 60;
  return h > 0 ? `${h} h ${m} min` : `${m} min`;
}
