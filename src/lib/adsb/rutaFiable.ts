import { difRumbo, rumboEntre } from "./geo";
import type { Aeropuerto, RutaVuelo } from "./types";

/** Posición y rumbo del avión necesarios para validar la ruta. */
export type PosAvion = {
  lat: number;
  lon: number;
  rumbo: number | null;
  enTierra: boolean;
};

export type RutaElegida = { ruta: RutaVuelo; confirmada: boolean };

// Desviación máxima entre el rumbo real y el rumbo hacia el destino para
// considerar que el avión se dirige de verdad a ese destino.
const UMBRAL_GRADOS = 80;

/**
 * ¿El avión se dirige hacia ese destino? true/false, o null si no se puede
 * saber (en tierra, sin rumbo, o destino sin coordenadas).
 */
export function coherenteConRumbo(
  avion: PosAvion,
  destino: Aeropuerto | null,
): boolean | null {
  if (
    avion.enTierra ||
    avion.rumbo === null ||
    !destino ||
    destino.lat === null ||
    destino.lon === null
  ) {
    return null;
  }
  const rumboDestino = rumboEntre(
    { lat: avion.lat, lon: avion.lon },
    { lat: destino.lat, lon: destino.lon },
  );
  return difRumbo(avion.rumbo, rumboDestino) <= UMBRAL_GRADOS;
}

function clave(a: Aeropuerto | null): string {
  return (a?.icao || a?.iata || "").toUpperCase();
}

function valida(r: RutaVuelo | null): r is RutaVuelo {
  return !!(r && clave(r.origen) && clave(r.destino));
}

function mismos(a: RutaVuelo, b: RutaVuelo): boolean {
  return clave(a.origen) === clave(b.origen) && clave(a.destino) === clave(b.destino);
}

/** Toma origen/destino de `base` pero conserva la compañía (solo la da adsbdb). */
function conCompania(base: RutaVuelo, comp: RutaVuelo | null): RutaVuelo {
  return {
    ...base,
    compania: base.compania ?? comp?.compania ?? null,
    companiaIcao: base.companiaIcao ?? comp?.companiaIcao ?? null,
  };
}

/**
 * Cruza la ruta de hexdb con la de adsbdb y elige la más fiable, validándola
 * con el rumbo real del avión. `confirmada` es false cuando la única ruta
 * disponible contradice hacia dónde vuela el avión.
 */
export function elegirRuta(
  hex: RutaVuelo | null,
  adsbdb: RutaVuelo | null,
  avion: PosAvion,
): RutaElegida | null {
  const h = valida(hex) ? hex : null;
  const a = valida(adsbdb) ? adsbdb : null;
  if (!h && !a) return null;

  if (h && a) {
    if (mismos(h, a)) return { ruta: conCompania(h, a), confirmada: true };
    const hc = coherenteConRumbo(avion, h.destino);
    const ac = coherenteConRumbo(avion, a.destino);
    if (hc === true && ac !== true) return { ruta: conCompania(h, a), confirmada: true };
    if (ac === true && hc !== true) return { ruta: conCompania(a, a), confirmada: true };
    // Ambas coherentes, ambas no, o indeterminadas: preferimos hexdb.
    return { ruta: conCompania(h, a), confirmada: hc === true };
  }

  const unica = (h ?? a) as RutaVuelo;
  const coh = coherenteConRumbo(avion, unica.destino);
  return { ruta: conCompania(unica, a), confirmada: coh !== false };
}
