import { describe, expect, it } from "vitest";
import { distanciaKm } from "./geo";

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
