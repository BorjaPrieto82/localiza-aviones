import { describe, expect, it } from "vitest";
import { distanciaKm, puntosGranCirculo, rumboEntre } from "./geo";

describe("distanciaKm", () => {
  it("es 0 para el mismo punto", () => {
    const p = { lat: 43.36, lon: -5.84 };
    expect(distanciaKm(p, p)).toBeCloseTo(0, 5);
  });

  it("calcula una distancia conocida (Oviedo–Gijón ≈ 25 km)", () => {
    const oviedo = { lat: 43.3619, lon: -5.8494 };
    const gijon = { lat: 43.5322, lon: -5.6611 };
    const d = distanciaKm(oviedo, gijon);
    expect(d).toBeGreaterThan(22);
    expect(d).toBeLessThan(28);
  });
});

describe("rumboEntre", () => {
  it("hacia el norte es ~0°", () => {
    expect(rumboEntre({ lat: 0, lon: 0 }, { lat: 1, lon: 0 })).toBeCloseTo(0, 0);
  });

  it("hacia el este es ~90°", () => {
    expect(rumboEntre({ lat: 0, lon: 0 }, { lat: 0, lon: 1 })).toBeCloseTo(
      90,
      0,
    );
  });

  it("hacia el sur es ~180°", () => {
    expect(rumboEntre({ lat: 0, lon: 0 }, { lat: -1, lon: 0 })).toBeCloseTo(
      180,
      0,
    );
  });

  it("devuelve siempre un valor en [0, 360)", () => {
    const r = rumboEntre({ lat: 10, lon: 10 }, { lat: 9, lon: 9 });
    expect(r).toBeGreaterThanOrEqual(0);
    expect(r).toBeLessThan(360);
  });
});

describe("puntosGranCirculo", () => {
  const a = { lat: 52.68, lon: 1.28 }; // Norwich
  const b = { lat: 28.05, lon: -16.57 }; // Tenerife Sur

  it("empieza en el origen y acaba en el destino", () => {
    const pts = puntosGranCirculo(a, b, 8);
    expect(pts).toHaveLength(9);
    expect(pts[0][0]).toBeCloseTo(a.lat, 3);
    expect(pts[0][1]).toBeCloseTo(a.lon, 3);
    expect(pts[8][0]).toBeCloseTo(b.lat, 3);
    expect(pts[8][1]).toBeCloseTo(b.lon, 3);
  });

  it("los puntos intermedios quedan entre ambos extremos", () => {
    const pts = puntosGranCirculo(a, b, 8);
    const medio = pts[4];
    expect(medio[0]).toBeLessThan(a.lat);
    expect(medio[0]).toBeGreaterThan(b.lat);
  });
});
