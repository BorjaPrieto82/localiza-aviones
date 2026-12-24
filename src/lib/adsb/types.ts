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

/** Aeropuerto de una ruta (datos de adsbdb). */
export type Aeropuerto = {
  iata: string | null;
  icao: string | null;
  nombre: string | null;
  ciudad: string | null;
  pais: string | null;
  lat: number | null;
  lon: number | null;
};

/** Compañía y ruta origen→destino de un vuelo (adsbdb). */
export type RutaVuelo = {
  compania: string | null;
  companiaIcao: string | null;
  origen: Aeropuerto | null;
  destino: Aeropuerto | null;
};

/** Datos del avión por matrícula/hex (adsbdb). */
export type DatosAvion = {
  modelo: string | null;
  fabricante: string | null;
  propietario: string | null;
  foto: string | null;
};

/** Progreso estimado de un vuelo a partir de la posición y la velocidad. */
export type Progreso = {
  fraccion: number; // 0..1 del trayecto recorrido
  distTotalKm: number;
  distRestanteKm: number;
  minTranscurridos: number | null; // estimado
  minRestantes: number | null; // estimado
};

/** Vuelo guardado como favorito (persiste en localStorage). */
export type Fav = { hex: string; callsign: string; matricula: string | null };
