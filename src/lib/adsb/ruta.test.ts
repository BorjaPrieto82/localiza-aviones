import { describe, expect, it } from "vitest";
import { parsearAvion, parsearRuta } from "./ruta";

const rutaJson = {
  response: {
    flightroute: {
      callsign: "EFW8AK",
      airline: { name: "BA Euroflyer", icao: "EFW", iata: "A0" },
      origin: {
        iata_code: "RAK",
        icao_code: "GMMX",
        name: "Menara Airport",
        municipality: "Marrakech",
        country_name: "Morocco",
        latitude: 31.6069,
        longitude: -8.0363,
      },
      destination: {
        iata_code: "LGW",
        icao_code: "EGKK",
        name: "Gatwick Airport",
        municipality: "London",
        country_name: "United Kingdom",
        latitude: 51.1481,
        longitude: -0.1903,
      },
    },
  },
};

describe("parsearRuta", () => {
  it("extrae compañía, origen y destino", () => {
    const r = parsearRuta(rutaJson)!;
    expect(r.compania).toBe("BA Euroflyer");
    expect(r.origen?.iata).toBe("RAK");
    expect(r.origen?.ciudad).toBe("Marrakech");
    expect(r.destino?.iata).toBe("LGW");
    expect(r.destino?.ciudad).toBe("London");
    expect(r.destino?.lat).toBeCloseTo(51.1481, 3);
  });

  it("devuelve null cuando adsbdb no conoce el callsign", () => {
    expect(parsearRuta({ response: "unknown callsign" })).toBeNull();
    expect(parsearRuta(null)).toBeNull();
  });
});

describe("parsearAvion", () => {
  it("extrae modelo, dueño y foto", () => {
    const a = parsearAvion({
      response: {
        aircraft: {
          type: "A321 231",
          manufacturer: "Airbus",
          registered_owner: "British Airways",
          url_photo_thumbnail: "https://x/thumb.jpg",
        },
      },
    })!;
    expect(a.modelo).toBe("A321 231");
    expect(a.propietario).toBe("British Airways");
    expect(a.foto).toBe("https://x/thumb.jpg");
  });
});
