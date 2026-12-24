import type { LatLon } from "./geo";
import type { Avion } from "./types";

const R = 6371; // km

/** Kilómetros recorridos a esa velocidad (kt) en los segundos dados. */
export function kmRecorridos(velocidadKt: number, segundos: number): number {
  return (velocidadKt * 1.852 * segundos) / 3600;
}

/**
 * Punto destino al avanzar `km` desde `pos` con ese rumbo (0 = norte, horario),
 * sobre el gran círculo.
 */
export function proyectar(pos: LatLon, rumboDeg: number, km: number): LatLon {
  const d = km / R;
  const t = (rumboDeg * Math.PI) / 180;
  const f1 = (pos.lat * Math.PI) / 180;
  const l1 = (pos.lon * Math.PI) / 180;
  const f2 = Math.asin(
    Math.sin(f1) * Math.cos(d) + Math.cos(f1) * Math.sin(d) * Math.cos(t),
  );
  const l2 =
    l1 +
    Math.atan2(
      Math.sin(t) * Math.sin(d) * Math.cos(f1),
      Math.cos(d) - Math.sin(f1) * Math.sin(f2),
    );
  return {
    lat: (f2 * 180) / Math.PI,
    lon: (((l2 * 180) / Math.PI + 540) % 360) - 180,
  };
}

/**
 * Avanza el avión por estima (rumbo + velocidad actuales) los segundos dados.
 * Solo se mueve si está en el aire y tiene rumbo y velocidad; si no, igual.
 */
export function avanzarAvion(a: Avion, segundos: number): Avion {
  if (a.enTierra || a.rumbo === null || !a.velocidadKt || a.velocidadKt <= 0) {
    return a;
  }
  const km = kmRecorridos(a.velocidadKt, segundos);
  if (km <= 0) return a;
  const p = proyectar({ lat: a.lat, lon: a.lon }, a.rumbo, km);
  return { ...a, lat: p.lat, lon: p.lon };
}
