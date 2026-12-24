import { describe, expect, it } from "vitest";
import { coherenteConRumbo, elegirRuta } from "./rutaFiable";
import type { Aeropuerto, RutaVuelo } from "./types";

function ap(icao: string, lat: number, lon: number): Aeropuerto {
  return { iata: icao, icao, nombre: icao, ciudad: icao, pais: null, lat, lon };
}

const norwich = ap("EGSH", 52.68, 1.28);
const tenerife = ap("GCTS", 28.05, -16.57);
const manchester = ap("EGCC", 53.35, -2.27);
const reus = ap("LERS", 41.15, 1.17);

// Avión sobre Galicia rumbo 203° (hacia el suroeste → Canarias).
const avionSur = { lat: 43.0, lon: -7.5, rumbo: 203, enTierra: false };

describe("coherenteConRumbo", () => {
  it("es true cuando el rumbo apunta al destino", () => {
    expect(coherenteConRumbo(avionSur, tenerife)).toBe(true);
  });

  it("es false cuando el destino está en dirección opuesta", () => {
    expect(coherenteConRumbo(avionSur, reus)).toBe(false);
  });

  it("es null (indeterminado) si está en tierra o sin rumbo", () => {
    expect(coherenteConRumbo({ ...avionSur, enTierra: true }, tenerife)).toBeNull();
    expect(coherenteConRumbo({ ...avionSur, rumbo: null }, tenerife)).toBeNull();
  });
});

function ruta(origen: Aeropuerto, destino: Aeropuerto, compania?: string): RutaVuelo {
  return {
    compania: compania ?? null,
    companiaIcao: null,
    origen,
    destino,
  };
}

describe("elegirRuta", () => {
  it("prefiere la ruta coherente con el rumbo real (hexdb acierta)", () => {
    const hex = ruta(norwich, tenerife);
    const adsbdb = ruta(manchester, reus, "TUI Airways");
    const r = elegirRuta(hex, adsbdb, avionSur);
    expect(r?.ruta.origen?.icao).toBe("EGSH");
    expect(r?.ruta.destino?.icao).toBe("GCTS");
    expect(r?.confirmada).toBe(true);
    // conserva la compañía, que solo da adsbdb
    expect(r?.ruta.compania).toBe("TUI Airways");
  });

  it("marca confirmada cuando ambas fuentes coinciden", () => {
    const r = elegirRuta(ruta(norwich, tenerife), ruta(norwich, tenerife), avionSur);
    expect(r?.confirmada).toBe(true);
    expect(r?.ruta.destino?.icao).toBe("GCTS");
  });

  it("marca sin confirmar una única ruta incoherente con el rumbo", () => {
    const r = elegirRuta(null, ruta(manchester, reus), avionSur);
    expect(r?.ruta.destino?.icao).toBe("LERS");
    expect(r?.confirmada).toBe(false);
  });

  it("devuelve null si no hay ninguna ruta", () => {
    expect(elegirRuta(null, null, avionSur)).toBeNull();
  });
});
