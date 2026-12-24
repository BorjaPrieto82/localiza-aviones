import type { MetadataRoute } from "next";

export const dynamic = "force-static";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Localiza Aviones",
    short_name: "Localiza Aviones",
    description:
      "Aviones volando ahora mismo sobre el mapa, con su rumbo, altitud y velocidad. Busca un vuelo por número o matrícula. Datos ADS-B de adsb.lol.",
    start_url: ".",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#0ea5e9",
    lang: "es",
    icons: [
      {
        src: "icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
    ],
  };
}
