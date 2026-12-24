/** Avión tal y como lo devuelve adsb.lol (solo los campos que usamos). */
export type AdsbAircraft = {
  hex?: string;
  flight?: string; // callsign, con espacios de relleno
  r?: string; // matrícula (registration)
  t?: string; // modelo ICAO (p. ej. B738)
  lat?: number;
  lon?: number;
  alt_baro?: number | "ground";
  gs?: number; // velocidad respecto al suelo (nudos)
  track?: number; // rumbo real (grados)
  true_heading?: number;
  mag_heading?: number;
  category?: string;
  squawk?: string;
};

export type AdsbResponse = { ac?: AdsbAircraft[] };

/** Avión normalizado para la interfaz. */
export type Avion = {
  id: string; // hex ICAO 24-bit
  callsign: string;
  matricula: string | null;
  modelo: string | null;
  lat: number;
  lon: number;
  altitudFt: number | null; // null si se desconoce
  enTierra: boolean;
  velocidadKt: number | null;
  rumbo: number | null; // 0–359 grados; null si se desconoce
  distanciaKm?: number;
};
