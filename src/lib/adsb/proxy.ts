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
