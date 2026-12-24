// La app es estática y adsb.lol no envía CORS, así que todas las peticiones
// pasan por un pequeño proxy PHP alojado junto a la app (/aviones/api.php).
export const PROXY_URL = "api.php";

export type ConsultaPunto = { lat: number; lon: number; distNm: number };
export type TipoVuelo = "callsign" | "reg" | "hex";

/** URL del proxy para los aviones alrededor de un punto (radio en millas náuticas). */
export function urlPunto(base: string, c: ConsultaPunto): string {
  const dist = Math.max(1, Math.min(250, Math.round(c.distNm)));
  const p = new URLSearchParams({
    lat: String(c.lat),
    lon: String(c.lon),
    dist: String(dist),
  });
  return `${base}?${p.toString()}`;
}

/** URL del proxy para buscar un vuelo por callsign, matrícula o hex. */
export function urlVuelo(base: string, tipo: TipoVuelo, valor: string): string {
  const p = new URLSearchParams({ [tipo]: valor });
  return `${base}?${p.toString()}`;
}

/** URL del proxy para la ruta (compañía + salida/destino) de un callsign. */
export function urlRuta(base: string, callsign: string): string {
  return `${base}?${new URLSearchParams({ route: callsign }).toString()}`;
}

/** URL del proxy para los datos del avión (modelo, dueño, foto). */
export function urlAvion(base: string, id: string): string {
  return `${base}?${new URLSearchParams({ aircraft: id }).toString()}`;
}

/** URL del proxy para la ruta de un callsign en hexdb (segunda fuente). */
export function urlHexRuta(base: string, callsign: string): string {
  return `${base}?${new URLSearchParams({ hexroute: callsign }).toString()}`;
}

/** URL del proxy para los datos de un aeropuerto por ICAO en hexdb. */
export function urlHexAeropuerto(base: string, icao: string): string {
  return `${base}?${new URLSearchParams({ hexairport: icao }).toString()}`;
}

/** URL del proxy para la traza real (posiciones ya recorridas) de un hex. */
export function urlTraza(base: string, hex: string): string {
  return `${base}?${new URLSearchParams({ trace: hex }).toString()}`;
}
