# Localiza Aviones

PWA para ver los aviones que están volando **ahora mismo** sobre el mapa, con su
rumbo, altitud y velocidad, y para **buscar un vuelo** concreto por número o
matrícula. Datos ADS-B de [adsb.lol](https://adsb.lol) (sin clave).

## Cómo funciona

- **Cerca de mí:** tocas un punto del mapa (o usas tu ubicación) y ves los
  aviones a X millas náuticas alrededor, cada uno con una flecha según su rumbo.
- **Buscar vuelo:** escribes el callsign (p. ej. `RYR89G8`) o la matrícula
  (`EC-NIK`) y centra el mapa en ese avión.

Como adsb.lol no envía CORS, las peticiones pasan por un pequeño **proxy PHP**
(`public/api.php`) alojado junto a la app, con caché de ~15 s para no agotar el
límite diario (500 peticiones/día, compartido por IP del servidor).

## Desarrollo

```bash
npm install --legacy-peer-deps
npm run dev    # http://localhost:3600/aviones
npm test
npm run build  # export estático en ./out (incluye api.php)
```

Next.js 16 (export estático, `basePath: /aviones`) · React 19 · Leaflet · Vitest.
