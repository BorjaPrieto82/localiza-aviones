import { describe, expect, it } from "vitest";
import { parsearTraza, simplificarTraza } from "./traza";

describe("parsearTraza", () => {
  it("extrae [t, lat, lon] de cada punto del path de OpenSky", () => {
    // path de OpenSky: [time, lat, lon, baro_altitude, true_track, on_ground]
    const pts = parsearTraza({
      path: [
        [1798133618, 45.722, 5.088, 0, 21, true],
        [1798133700, 45.9, 5.2, 2000, 22, false],
      ],
    });
    expect(pts).toEqual([
      { t: 1798133618, lat: 45.722, lon: 5.088 },
      { t: 1798133700, lat: 45.9, lon: 5.2 },
    ]);
  });

  it("ignora puntos sin coordenadas y json sin path", () => {
    expect(parsearTraza({ path: [[0, null, null]] })).toEqual([]);
    expect(parsearTraza({})).toEqual([]);
    expect(parsearTraza(null)).toEqual([]);
  });
});

describe("simplificarTraza", () => {
  const p = (t: number, lat: number, lon: number) => ({ t, lat, lon });

  it("devuelve el recorrido como [lat, lon][]", () => {
    expect(
      simplificarTraza([p(0, 1, 1), p(60, 2, 2), p(120, 3, 3)]),
    ).toEqual([
      [1, 1],
      [2, 2],
      [3, 3],
    ]);
  });

  it("conserva el último punto (posición actual) al submuestrear", () => {
    const puntos = Array.from({ length: 1000 }, (_, i) => p(i * 30, i, i));
    const linea = simplificarTraza(puntos);
    expect(linea.length).toBeLessThanOrEqual(300);
    expect(linea[linea.length - 1]).toEqual([999, 999]);
  });

  it("devuelve [] sin puntos", () => {
    expect(simplificarTraza([])).toEqual([]);
  });
});
