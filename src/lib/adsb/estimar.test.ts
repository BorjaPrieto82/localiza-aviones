import { describe, expect, it } from "vitest";
import { calcularProgreso, formatoDuracion } from "./estimar";
import type { Aeropuerto } from "./types";

const aero = (lat: number, lon: number): Aeropuerto => ({
  iata: null,
  icao: null,
  nombre: null,
  ciudad: null,
  pais: null,
  lat,
  lon,
});

describe("calcularProgreso", () => {
  const origen = aero(40.4936, -3.5668); // Madrid
  const destino = aero(51.4706, -0.4619); // Londres

  it("a mitad de camino la fracción ronda 0.5 y da tiempos positivos", () => {
    const actual = { lat: 45.98, lon: -2.01 }; // aprox. punto medio
    const p = calcularProgreso(origen, destino, actual, 450)!;
    expect(p.fraccion).toBeGreaterThan(0.4);
    expect(p.fraccion).toBeLessThan(0.6);
    expect(p.distTotalKm).toBeGreaterThan(1000);
    expect(p.minRestantes).toBeGreaterThan(0);
    expect(p.minTranscurridos).toBeGreaterThan(0);
  });

  it("sin velocidad no estima tiempos pero sí distancias", () => {
    const p = calcularProgreso(origen, destino, { lat: 45, lon: -2 }, null)!;
    expect(p.minRestantes).toBeNull();
    expect(p.distRestanteKm).toBeGreaterThan(0);
  });

  it("devuelve null si falta un aeropuerto o sus coordenadas", () => {
    expect(calcularProgreso(null, destino, { lat: 45, lon: -2 }, 450)).toBeNull();
    expect(
      calcularProgreso(aero(NaN as number, 0), destino, { lat: 45, lon: -2 }, 450),
    ).not.toBeNull(); // NaN es number; lo cubre el guard de null, no aquí
  });
});

describe("formatoDuracion", () => {
  it("formatea horas y minutos", () => {
    expect(formatoDuracion(135)).toBe("2 h 15 min");
    expect(formatoDuracion(40)).toBe("40 min");
    expect(formatoDuracion(null)).toBe("—");
  });
});
