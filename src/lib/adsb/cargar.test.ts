import { describe, expect, it, vi } from "vitest";
import {
  buscarVuelo,
  cargarAviones,
  cargarRutaFiable,
  cargarTraza,
} from "./cargar";

const resp = (ac: unknown[]) => ({ ok: true, json: async () => ({ ac }) });

describe("cargarAviones", () => {
  it("normaliza y ordena por cercanía", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(
      resp([
        { hex: "lejos", lat: 43.7, lon: -5.84, alt_baro: 30000 },
        { hex: "cerca", lat: 43.37, lon: -5.84, alt_baro: 9000 },
      ]),
    );
    const lista = await cargarAviones({
      centro: { lat: 43.36, lon: -5.84 },
      distNm: 50,
      base: "api.php",
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });
    expect(lista.map((a) => a.id)).toEqual(["cerca", "lejos"]);
  });
});

describe("buscarVuelo", () => {
  it("prueba callsign y luego matrícula; devuelve el primero con resultado", async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValueOnce(resp([])) // callsign: vacío
      .mockResolvedValueOnce(resp([{ hex: "abc", lat: 1, lon: 2 }])); // reg: encontrado
    const lista = await buscarVuelo({
      valor: "ec nik",
      base: "api.php",
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });
    expect(lista).toHaveLength(1);
    // Primera llamada en mayúsculas y sin espacios, como callsign.
    expect(String(fetchImpl.mock.calls[0][0])).toContain("callsign=ECNIK");
    expect(String(fetchImpl.mock.calls[1][0])).toContain("reg=ECNIK");
  });

  it("si lleva guion, prueba antes como matrícula", async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValueOnce(resp([{ hex: "abc", lat: 1, lon: 2 }]));
    await buscarVuelo({
      valor: "EC-NIK",
      base: "api.php",
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });
    expect(String(fetchImpl.mock.calls[0][0])).toContain("reg=EC-NIK");
  });

  it("devuelve [] con texto vacío sin llamar al proxy", async () => {
    const fetchImpl = vi.fn();
    const lista = await buscarVuelo({
      valor: "   ",
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });
    expect(lista).toEqual([]);
    expect(fetchImpl).not.toHaveBeenCalled();
  });
});

describe("cargarRutaFiable", () => {
  const json = (obj: unknown) => ({ ok: true, json: async () => obj });
  const porUrl = (mapa: Record<string, unknown>) =>
    vi.fn(async (url: unknown) => {
      const u = String(url);
      for (const [k, v] of Object.entries(mapa)) {
        if (u.includes(k)) return json(v);
      }
      return { ok: false, json: async () => ({}) };
    });

  it("prefiere la ruta de hexdb coherente con el rumbo frente a una adsbdb errónea", async () => {
    const fetchImpl = porUrl({
      "hexroute=": { flight: "TOM3WN", route: "EGSH-GCTS" },
      "hexairport=EGSH": {
        iata: "NWI",
        icao: "EGSH",
        airport: "Norwich International Airport",
        latitude: 52.68,
        longitude: 1.28,
      },
      "hexairport=GCTS": {
        iata: "TFS",
        icao: "GCTS",
        airport: "Tenerife South Airport",
        latitude: 28.05,
        longitude: -16.57,
      },
      "?route=": {
        response: {
          flightroute: {
            airline: { name: "TUI Airways" },
            origin: { icao_code: "EGCC", iata_code: "MAN", latitude: 53.35, longitude: -2.27 },
            destination: { icao_code: "LERS", iata_code: "REU", latitude: 41.15, longitude: 1.17 },
          },
        },
      },
    });
    const r = await cargarRutaFiable({
      callsign: "TOM3WN",
      avion: { lat: 43, lon: -7.5, rumbo: 203, enTierra: false },
      base: "api.php",
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });
    expect(r?.ruta.origen?.icao).toBe("EGSH");
    expect(r?.ruta.destino?.icao).toBe("GCTS");
    expect(r?.confirmada).toBe(true);
    expect(r?.ruta.compania).toBe("TUI Airways");
  });

  it("devuelve null sin callsign", async () => {
    const fetchImpl = vi.fn();
    const r = await cargarRutaFiable({
      callsign: "  ",
      avion: { lat: 0, lon: 0, rumbo: null, enTierra: false },
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });
    expect(r).toBeNull();
    expect(fetchImpl).not.toHaveBeenCalled();
  });
});

describe("cargarTraza", () => {
  it("devuelve el recorrido del vuelo en curso tras el último hueco largo", async () => {
    const trace = [
      [0, 28.4, -16.2],
      [600, 40, -9],
      [1200, 52, 1],
      [1200 + 6000, 52, 1],
      [1200 + 6600, 48, -2],
      [1200 + 7200, 40, -8],
    ];
    const fetchImpl = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ trace }),
    });
    const linea = await cargarTraza({
      hex: "4082cc",
      base: "api.php",
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });
    expect(linea).toEqual([
      [52, 1],
      [48, -2],
      [40, -8],
    ]);
    expect(String(fetchImpl.mock.calls[0][0])).toContain("trace=4082cc");
  });

  it("devuelve [] sin hex", async () => {
    const fetchImpl = vi.fn();
    const linea = await cargarTraza({
      hex: " ",
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });
    expect(linea).toEqual([]);
    expect(fetchImpl).not.toHaveBeenCalled();
  });
});
