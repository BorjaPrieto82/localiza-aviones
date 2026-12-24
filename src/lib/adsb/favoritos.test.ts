import { beforeEach, describe, expect, it } from "vitest";
import {
  alternarFavorito,
  esFavorito,
  guardarFavoritos,
  leerFavoritos,
} from "./favoritos";
import type { Fav } from "./types";

function almacenFalso(): Storage {
  const m = new Map<string, string>();
  return {
    get length() {
      return m.size;
    },
    clear: () => m.clear(),
    getItem: (k: string) => (m.has(k) ? m.get(k)! : null),
    key: (i: number) => Array.from(m.keys())[i] ?? null,
    removeItem: (k: string) => void m.delete(k),
    setItem: (k: string, v: string) => void m.set(k, v),
  };
}

const uno: Fav = { hex: "abc123", callsign: "RYR89G8", matricula: "EC-NIK" };

describe("favoritos", () => {
  let st: Storage;
  beforeEach(() => {
    st = almacenFalso();
  });

  it("guarda y lee favoritos (persistencia)", () => {
    guardarFavoritos([uno], st);
    expect(leerFavoritos(st)).toEqual([uno]);
  });

  it("devuelve lista vacía cuando no hay nada o el JSON es inválido", () => {
    expect(leerFavoritos(st)).toEqual([]);
    st.setItem("aviones:favoritos", "no-es-json");
    expect(leerFavoritos(st)).toEqual([]);
  });

  it("alternarFavorito añade si no está y quita si está", () => {
    const tras1 = alternarFavorito(uno, []);
    expect(esFavorito("abc123", tras1)).toBe(true);
    const tras2 = alternarFavorito(uno, tras1);
    expect(esFavorito("abc123", tras2)).toBe(false);
  });
});
