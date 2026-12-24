import { describe, expect, it } from "vitest";
import {
  urlAvion,
  urlHexAeropuerto,
  urlHexRuta,
  urlPunto,
  urlRuta,
  urlTraza,
  urlVuelo,
} from "./proxy";

describe("urlPunto", () => {
  it("construye la query con lat, lon y dist", () => {
    const u = urlPunto("api.php", { lat: 43.36, lon: -5.84, distNm: 50 });
    expect(u).toBe("api.php?lat=43.36&lon=-5.84&dist=50");
  });

  it("limita el radio a [1, 250] millas náuticas", () => {
    expect(urlPunto("api.php", { lat: 1, lon: 2, distNm: 999 })).toContain(
      "dist=250",
    );
    expect(urlPunto("api.php", { lat: 1, lon: 2, distNm: 0 })).toContain(
      "dist=1",
    );
  });
});

describe("urlVuelo", () => {
  it("construye la query según el tipo", () => {
    expect(urlVuelo("api.php", "callsign", "RYR89G8")).toBe(
      "api.php?callsign=RYR89G8",
    );
    expect(urlVuelo("api.php", "reg", "EC-NIK")).toBe(
      "api.php?reg=EC-NIK",
    );
  });
});

describe("urlRuta y urlAvion", () => {
  it("construyen las queries de ruta y avión", () => {
    expect(urlRuta("api.php", "RYR89G8")).toBe("api.php?route=RYR89G8");
    expect(urlAvion("api.php", "EC-NIK")).toBe("api.php?aircraft=EC-NIK");
  });
});

describe("urlHexRuta y urlHexAeropuerto", () => {
  it("construyen las queries de la segunda fuente (hexdb)", () => {
    expect(urlHexRuta("api.php", "TOM3WN")).toBe("api.php?hexroute=TOM3WN");
    expect(urlHexAeropuerto("api.php", "EGSH")).toBe(
      "api.php?hexairport=EGSH",
    );
  });
});

describe("urlTraza", () => {
  it("construye la query de la traza por hex", () => {
    expect(urlTraza("api.php", "4082cc")).toBe("api.php?trace=4082cc");
  });
});
