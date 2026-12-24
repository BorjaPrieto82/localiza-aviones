"use client";

import L from "leaflet";
import { useEffect, useState } from "react";
import {
  Circle,
  MapContainer,
  Marker,
  Polyline,
  Popup,
  TileLayer,
  useMap,
  useMapEvents,
} from "react-leaflet";
import { puntosGranCirculo } from "@/lib/adsb/geo";
import { avanzarAvion } from "@/lib/adsb/mover";
import type { Avion } from "@/lib/adsb/types";

export type Punto = { lat: number; lon: number };
export type Trayecto = { origen: Punto; destino: Punto };

const DEFECTO: Punto = { lat: 43.3619, lon: -5.8494 }; // Oviedo

// Avión visto desde arriba, apuntando al norte; se rota según el rumbo.
function iconoAvion(rumbo: number | null, color: string, destacado: boolean) {
  const size = destacado ? 34 : 26;
  const rot = rumbo ?? 0;
  const plane = `<path d="M12 2 L13.3 9 L22 14 L22 16 L13.3 13.4 L13.1 19 L16 21 L16 22 L12 20.8 L8 22 L8 21 L10.9 19 L10.7 13.4 L2 16 L2 14 L10.7 9 Z" fill="${color}" stroke="white" stroke-width="1.1" stroke-linejoin="round"/>`;
  // Si no hay rumbo (en tierra o sin dato), un punto en vez de flecha.
  const inner =
    rumbo === null
      ? `<circle cx="12" cy="12" r="5" fill="${color}" stroke="white" stroke-width="1.5"/>`
      : `<g transform="rotate(${rot} 12 12)">${plane}</g>`;
  return L.divIcon({
    className: "",
    html: `<svg viewBox="0 0 24 24" width="${size}" height="${size}" style="filter:drop-shadow(0 1px 2px rgba(0,0,0,.45))">${inner}</svg>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -size / 2],
  });
}

// Cache de iconos por rumbo/color/destacado: así durante la animación se
// reutiliza la misma instancia (solo cambia la posición, no el icono) y el
// marcador no parpadea.
const cacheIconos = new Map<string, L.DivIcon>();
function iconoAvionMemo(
  rumbo: number | null,
  color: string,
  destacado: boolean,
): L.DivIcon {
  const clave = `${rumbo}|${color}|${destacado}`;
  let ic = cacheIconos.get(clave);
  if (!ic) {
    ic = iconoAvion(rumbo, color, destacado);
    cacheIconos.set(clave, ic);
  }
  return ic;
}

const iconoCentro = L.divIcon({
  className: "",
  html: `<div style="width:16px;height:16px;border-radius:50%;background:#0f172a;border:3px solid white;box-shadow:0 0 0 2px #0f172a"></div>`,
  iconSize: [16, 16],
  iconAnchor: [8, 8],
});

function AjustarVista({
  centro,
  radioNm,
  aviones,
  destacadoId,
  trayecto,
}: {
  centro: Punto | null;
  radioNm: number;
  aviones: Avion[];
  destacadoId?: string;
  trayecto?: Trayecto | null;
}) {
  const map = useMap();
  useEffect(() => {
    const dest = destacadoId
      ? aviones.find((a) => a.id === destacadoId)
      : undefined;
    if (dest && trayecto) {
      // Encuadra el avión y su ruta completa: así se ve el trayecto entero y
      // la línea se proyecta correctamente (fitBounds reajusta la vista).
      map.fitBounds(
        L.latLngBounds([
          [dest.lat, dest.lon],
          [trayecto.origen.lat, trayecto.origen.lon],
          [trayecto.destino.lat, trayecto.destino.lon],
        ]).pad(0.12),
      );
    } else if (dest) {
      map.setView([dest.lat, dest.lon], 9);
    } else if (centro) {
      const bounds = L.latLng(centro.lat, centro.lon).toBounds(
        radioNm * 1852 * 2,
      );
      map.fitBounds(bounds.pad(0.05));
    } else if (aviones.length > 0) {
      const pts = aviones.map((a) => [a.lat, a.lon] as [number, number]);
      map.fitBounds(L.latLngBounds(pts).pad(0.2));
    }
    const t = setTimeout(() => {
      try {
        map.invalidateSize();
      } catch {
        // el mapa pudo desmontarse (StrictMode en dev)
      }
    }, 100);
    return () => clearTimeout(t);
    // Re-encuadra al cambiar centro/radio/destacado/trayecto, no al refrescar.
  }, [centro, radioNm, destacadoId, trayecto, map]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}

function ClicMapa({ onPick }: { onPick?: (p: Punto) => void }) {
  useMapEvents({
    click(e) {
      onPick?.({ lat: e.latlng.lat, lon: e.latlng.lng });
    },
  });
  return null;
}

export function MapaAviones({
  aviones,
  centro = null,
  radioNm = 100,
  destacadoId,
  mostrarRadio = true,
  trayecto = null,
  onPick,
  onElegirAvion,
}: {
  aviones: Avion[];
  centro?: Punto | null;
  radioNm?: number;
  destacadoId?: string;
  mostrarRadio?: boolean;
  trayecto?: Trayecto | null;
  onPick?: (p: Punto) => void;
  onElegirAvion?: (a: Avion) => void;
}) {
  // Posiciones animadas: parten de los datos reales y se deslizan por estima
  // (rumbo + velocidad) entre refrescos. Cada vez que llegan datos reales
  // nuevos, se corrigen a la posición verdadera.
  const [posiciones, setPosiciones] = useState<Avion[]>(aviones);
  useEffect(() => {
    setPosiciones(aviones);
  }, [aviones]);

  useEffect(() => {
    let activo = true;
    let ultimo = performance.now();
    let raf = requestAnimationFrame(function paso(ahora) {
      const dt = (ahora - ultimo) / 1000;
      if (dt >= 0.2) {
        ultimo = ahora;
        setPosiciones((prev) => prev.map((a) => avanzarAvion(a, dt)));
      }
      if (activo) raf = requestAnimationFrame(paso);
    });
    return () => {
      activo = false;
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <MapContainer
      center={[centro?.lat ?? DEFECTO.lat, centro?.lon ?? DEFECTO.lon]}
      zoom={8}
      className="absolute inset-0 h-full w-full"
    >
      <TileLayer
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
      />
      {centro && (
        <>
          {mostrarRadio && (
            <Circle
              center={[centro.lat, centro.lon]}
              radius={radioNm * 1852}
              pathOptions={{ color: "#0ea5e9", weight: 1, fillOpacity: 0.05 }}
            />
          )}
          <Marker position={[centro.lat, centro.lon]} icon={iconoCentro}>
            <Popup>Tu punto</Popup>
          </Marker>
        </>
      )}
      {trayecto && (
        <Polyline
          positions={puntosGranCirculo(
            { lat: trayecto.origen.lat, lon: trayecto.origen.lon },
            { lat: trayecto.destino.lat, lon: trayecto.destino.lon },
          )}
          pathOptions={{
            color: "#0284c7",
            weight: 3,
            opacity: 0.4,
            dashArray: "2 8",
            lineCap: "round",
          }}
        />
      )}
      {posiciones.map((a) => {
        const destacado = a.id === destacadoId;
        const color = destacado ? "#f59e0b" : a.enTierra ? "#64748b" : "#0284c7";
        return (
          <Marker
            key={a.id}
            position={[a.lat, a.lon]}
            icon={iconoAvionMemo(a.rumbo, color, destacado)}
            zIndexOffset={destacado ? 1000 : 0}
            eventHandlers={{ click: () => onElegirAvion?.(a) }}
          />
        );
      })}
      <ClicMapa onPick={onPick} />
      <AjustarVista
        centro={centro}
        radioNm={radioNm}
        aviones={aviones}
        destacadoId={destacadoId}
        trayecto={trayecto}
      />
    </MapContainer>
  );
}
