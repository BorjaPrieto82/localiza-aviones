import { describe, expect, it } from "vitest";
import { avanzarAvion, kmRecorridos, proyectar } from "./mover";
import type { Avion } from "./types";

const base: Avion = {
  id: "abc",
  callsign: "TST1",
  matricula: "EC-TST",
  modelo: "A320",
  lat: 0,
  lon: 0,
  altitudFt: 35000,
  enTierra: false,
  velocidadKt: 600,
  rumbo: 90,
};

describe("kmRecorridos", () => {
  it("convierte kt·tiempo en km", () => {
    expect(kmRecorridos(480, 3600)).toBeCloseTo(888.96, 2);
    expect(kmRecorridos(600, 10)).toBeCloseTo(3.0867, 3);
  });
});

describe("proyectar", () => {
  it("al este ~111 km desde el ecuador suma ~1° de longitud", () => {
    const p = proyectar({ lat: 0, lon: 0 }, 90, 111.195);
    expect(p.lon).toBeCloseTo(1, 2);
    expect(p.lat).toBeCloseTo(0, 5);
  });

  it("al norte ~111 km suma ~1° de latitud", () => {
    const p = proyectar({ lat: 0, lon: 0 }, 0, 111.195);
    expect(p.lat).toBeCloseTo(1, 2);
    expect(p.lon).toBeCloseTo(0, 5);
  });
});

describe("avanzarAvion", () => {
  it("mueve el avión en el aire hacia su rumbo", () => {
    const a = avanzarAvion(base, 10);
    expect(a.lon).toBeGreaterThan(0); // rumbo 90 = este
    expect(a.lat).toBeCloseTo(0, 4);
    expect(a.callsign).toBe("TST1"); // conserva el resto
  });

  it("no mueve si está en tierra, sin rumbo o sin velocidad", () => {
    expect(avanzarAvion({ ...base, enTierra: true }, 10)).toEqual({
      ...base,
      enTierra: true,
    });
    expect(avanzarAvion({ ...base, rumbo: null }, 10).lon).toBe(0);
    expect(avanzarAvion({ ...base, velocidadKt: null }, 10).lon).toBe(0);
  });
});
