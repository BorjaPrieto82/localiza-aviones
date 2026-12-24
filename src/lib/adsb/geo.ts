export type LatLon = { lat: number; lon: number };

/** Distancia en km entre dos puntos (haversine). */
export function distanciaKm(a: LatLon, b: LatLon): number {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLon = ((b.lon - a.lon) * Math.PI) / 180;
  const la1 = (a.lat * Math.PI) / 180;
  const la2 = (b.lat * Math.PI) / 180;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(la1) * Math.cos(la2) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Rumbo inicial (0–359°, 0 = norte, horario) del gran círculo de `a` a `b`. */
export function rumboEntre(a: LatLon, b: LatLon): number {
  const f1 = (a.lat * Math.PI) / 180;
  const f2 = (b.lat * Math.PI) / 180;
  const dLon = ((b.lon - a.lon) * Math.PI) / 180;
  const y = Math.sin(dLon) * Math.cos(f2);
  const x =
    Math.cos(f1) * Math.sin(f2) -
    Math.sin(f1) * Math.cos(f2) * Math.cos(dLon);
  const t = (Math.atan2(y, x) * 180) / Math.PI;
  return (t + 360) % 360;
}

/** Diferencia angular mínima entre dos rumbos (0–180°). */
export function difRumbo(a: number, b: number): number {
  const d = Math.abs(((a - b + 540) % 360) - 180);
  return d;
}

/**
 * `n`+1 puntos [lat, lon] a lo largo del gran círculo de `a` a `b`
 * (interpolación esférica), para dibujar el trayecto en el mapa.
 */
export function puntosGranCirculo(
  a: LatLon,
  b: LatLon,
  n = 64,
): [number, number][] {
  const toRad = Math.PI / 180;
  const f1 = a.lat * toRad;
  const l1 = a.lon * toRad;
  const f2 = b.lat * toRad;
  const l2 = b.lon * toRad;
  const dLat = f2 - f1;
  const dLon = l2 - l1;
  const hav =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(f1) * Math.cos(f2) * Math.sin(dLon / 2) ** 2;
  const delta = 2 * Math.asin(Math.min(1, Math.sqrt(hav)));
  const pts: [number, number][] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    if (delta < 1e-9) {
      pts.push([a.lat, a.lon]);
      continue;
    }
    const A = Math.sin((1 - t) * delta) / Math.sin(delta);
    const B = Math.sin(t * delta) / Math.sin(delta);
    const x = A * Math.cos(f1) * Math.cos(l1) + B * Math.cos(f2) * Math.cos(l2);
    const y = A * Math.cos(f1) * Math.sin(l1) + B * Math.cos(f2) * Math.sin(l2);
    const z = A * Math.sin(f1) + B * Math.sin(f2);
    const lat = Math.atan2(z, Math.sqrt(x * x + y * y)) / toRad;
    const lon = Math.atan2(y, x) / toRad;
    pts.push([lat, lon]);
  }
  return pts;
}
