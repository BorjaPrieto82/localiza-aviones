import { describe, expect, it } from "vitest";
import { destacadoPrimero } from "./orden";
import type { Avion } from "./types";

const a = (id: string): Avion => ({
  id,
  callsign: id,
  matricula: null,
  modelo: null,
  lat: 0,
  lon: 0,
  altitudFt: null,
  enTierra: false,
  velocidadKt: null,
  rumbo: null,
});

describe("destacadoPrimero", () => {
  const lista = [a("1"), a("2"), a("3")];

  it("mueve el avión elegido al principio y conserva el resto en orden", () => {
    expect(destacadoPrimero(lista, "3").map((x) => x.id)).toEqual([
      "3",
      "1",
      "2",
    ]);
  });

  it("no cambia nada si no hay id, ya es el primero o no está", () => {
    expect(destacadoPrimero(lista).map((x) => x.id)).toEqual(["1", "2", "3"]);
    expect(destacadoPrimero(lista, "1").map((x) => x.id)).toEqual([
      "1",
      "2",
      "3",
    ]);
    expect(destacadoPrimero(lista, "9").map((x) => x.id)).toEqual([
      "1",
      "2",
      "3",
    ]);
  });
});
