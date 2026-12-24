import { describe, expect, it, vi } from "vitest";
import { pedir } from "./cliente";

const ok = (ac: unknown[]) => ({ ok: true, json: async () => ({ ac }) });

describe("pedir", () => {
  it("devuelve la lista ac y pasa una señal de aborto", async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValue(ok([{ hex: "abc", lat: 1, lon: 2 }]));
    const ac = await pedir("api.php?lat=1&lon=2&dist=50", {
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });
    expect(ac).toHaveLength(1);
    const [, init] = fetchImpl.mock.calls[0];
    expect(init.signal).toBeInstanceOf(AbortSignal);
  });

  it("devuelve [] si la respuesta no trae ac", async () => {
    const fetchImpl = vi.fn().mockResolvedValue({ ok: true, json: async () => ({}) });
    const ac = await pedir("api.php", {
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });
    expect(ac).toEqual([]);
  });

  it("lanza si el proxy responde con error", async () => {
    const fetchImpl = vi.fn().mockResolvedValue({ ok: false, status: 502 });
    await expect(
      pedir("api.php", { fetchImpl: fetchImpl as unknown as typeof fetch }),
    ).rejects.toThrow();
  });
});
