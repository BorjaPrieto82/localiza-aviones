import { describe, expect, it } from "vitest";
import { parsearTraza, tramoActual } from "./traza";

describe("parsearTraza", () => {
  it("extrae [t, lat, lon] de cada punto", () => {
    const pts = parsearTraza({
      trace: [
        [0, 28.4, -16.2, 1000, 300, 10],
        [10, 28.5, -16.1, 2000, 310, 12],
      ],
    });
    expect(pts).toEqual([
      { t: 0, lat: 28.4, lon: -16.2 },
      { t: 10, lat: 28.5, lon: -16.1 },
    ]);
  });

  it("ignora puntos sin coordenadas y json sin traza", () => {
    expect(parsearTraza({ trace: [[0, null, null]] })).toEqual([]);
    expect(parsearTraza({})).toEqual([]);
    expect(parsearTraza(null)).toEqual([]);
  });
});

describe("tramoActual", () => {
  const p = (t: number, lat: number, lon: number) => ({ t, lat, lon });

  it("devuelve solo los puntos tras el último hueco largo (parada en tierra)", () => {
    const puntos = [
      p(0, 28.4, -16.2),
      p(600, 40, -9),
      p(1200, 52, 1), // llega al origen del vuelo siguiente
      p(1200 + 6000, 52, 1), // 100 min parado
      p(1200 + 6600, 48, -2),
      p(1200 + 7200, 40, -8), // posición actual
    ];
    const linea = tramoActual(puntos);
    expect(linea).toEqual([
      [52, 1],
      [48, -2],
      [40, -8],
    ]);
  });

  it("si no hay huecos largos, devuelve todo el recorrido", () => {
    const puntos = [p(0, 1, 1), p(60, 2, 2), p(120, 3, 3)];
    expect(tramoActual(puntos)).toEqual([
      [1, 1],
      [2, 2],
      [3, 3],
    ]);
  });

  it("conserva el último punto (posición actual) al submuestrear", () => {
    const puntos = Array.from({ length: 1000 }, (_, i) => p(i * 30, i, i));
    const linea = tramoActual(puntos);
    expect(linea.length).toBeLessThanOrEqual(300);
    expect(linea[linea.length - 1]).toEqual([999, 999]);
  });

  it("devuelve [] sin puntos", () => {
    expect(tramoActual([])).toEqual([]);
  });
});
