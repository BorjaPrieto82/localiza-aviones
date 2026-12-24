import { describe, expect, it } from "vitest";
import { parsearHexAeropuerto, parsearHexRuta } from "./hexdb";

describe("parsearHexRuta", () => {
  it("separa la ruta ICAO en origen y destino", () => {
    expect(
      parsearHexRuta({ flight: "TOM3WN", route: "EGSH-GCTS" }),
    ).toEqual(["EGSH", "GCTS"]);
  });

  it("admite rutas con escala (varios tramos)", () => {
    expect(parsearHexRuta({ route: "A-B-C" })).toEqual(["A", "B", "C"]);
  });

  it("devuelve null si no hay ruta usable", () => {
    expect(parsearHexRuta({ route: "" })).toBeNull();
    expect(parsearHexRuta({ status: "404" })).toBeNull();
    expect(parsearHexRuta(null)).toBeNull();
    expect(parsearHexRuta({ route: "EGSH" })).toBeNull(); // falta destino
  });
});

describe("parsearHexAeropuerto", () => {
  it("extrae iata, icao, nombre, ciudad y coordenadas", () => {
    const ap = parsearHexAeropuerto({
      country_code: "GB",
      region_name: "England",
      iata: "NWI",
      icao: "EGSH",
      airport: "Norwich International Airport",
      latitude: 52.6758,
      longitude: 1.28278,
    });
    expect(ap).toMatchObject({
      iata: "NWI",
      icao: "EGSH",
      nombre: "Norwich International Airport",
      ciudad: "Norwich",
      lat: 52.6758,
      lon: 1.28278,
    });
  });

  it("deriva la ciudad quitando el sufijo Airport", () => {
    expect(
      parsearHexAeropuerto({ icao: "EGCC", airport: "Manchester Airport" })
        ?.ciudad,
    ).toBe("Manchester");
  });

  it("devuelve null si no hay datos de aeropuerto", () => {
    expect(parsearHexAeropuerto({ status: "404" })).toBeNull();
    expect(parsearHexAeropuerto(null)).toBeNull();
  });
});
