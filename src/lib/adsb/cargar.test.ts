import { describe, expect, it, vi } from "vitest";
import { buscarVuelo, cargarAviones } from "./cargar";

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
