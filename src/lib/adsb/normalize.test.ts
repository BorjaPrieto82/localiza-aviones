import { describe, expect, it } from "vitest";
import { normalizarAvion, normalizarLista } from "./normalize";
import type { AdsbAircraft } from "./types";

describe("normalizarAvion", () => {
  it("mapea los campos y limpia el callsign", () => {
    const ac: AdsbAircraft = {
      hex: "3c0ca7",
      flight: "TUI5E   ",
      r: "D-ATUO",
      t: "B738",
      lat: 43.37,
      lon: -6.77,
      alt_baro: 38000,
      gs: 416.3,
      track: 30.14,
    };
    const a = normalizarAvion(ac)!;
    expect(a.id).toBe("3c0ca7");
    expect(a.callsign).toBe("TUI5E");
    expect(a.matricula).toBe("D-ATUO");
    expect(a.modelo).toBe("B738");
    expect(a.altitudFt).toBe(38000);
    expect(a.enTierra).toBe(false);
    expect(a.velocidadKt).toBe(416);
    expect(a.rumbo).toBe(30);
  });

  it("marca en tierra cuando alt_baro es 'ground'", () => {
    const a = normalizarAvion({
      hex: "abc",
      lat: 1,
      lon: 2,
      alt_baro: "ground",
    })!;
    expect(a.enTierra).toBe(true);
    expect(a.altitudFt).toBeNull();
  });

  it("usa true_heading si no hay track y normaliza a 0–359", () => {
    const a = normalizarAvion({
      hex: "abc",
      lat: 1,
      lon: 2,
      true_heading: 365,
    })!;
    expect(a.rumbo).toBe(5);
  });

  it("descarta aviones sin posición", () => {
    expect(normalizarAvion({ hex: "abc", t: "B738" })).toBeNull();
  });
});

describe("normalizarLista", () => {
  it("deduplica por id y ordena por cercanía al centro", () => {
    const centro = { lat: 43.36, lon: -5.84 };
    const acs: AdsbAircraft[] = [
      { hex: "lejos", lat: 43.6, lon: -5.84, alt_baro: 30000 },
      { hex: "cerca", lat: 43.37, lon: -5.84, alt_baro: 10000 },
      { hex: "cerca", lat: 43.37, lon: -5.84, alt_baro: 10000 },
    ];
    const lista = normalizarLista(acs, centro);
    expect(lista).toHaveLength(2);
    expect(lista[0].id).toBe("cerca");
    expect(lista[1].id).toBe("lejos");
    expect(lista[0].distanciaKm).toBeGreaterThan(0);
  });
});
