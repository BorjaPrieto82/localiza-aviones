"use client";

import { useEffect, useState } from "react";
import { cargarAvion, cargarRuta } from "@/lib/adsb/cargar";
import { calcularProgreso, formatoDuracion } from "@/lib/adsb/estimar";
import type { Avion, DatosAvion, Progreso, RutaVuelo } from "@/lib/adsb/types";

function Dato({ etiqueta, valor }: { etiqueta: string; valor: string }) {
  return (
    <div className="rounded-lg bg-slate-50 px-2.5 py-1.5 dark:bg-slate-800/60">
      <div className="text-[11px] uppercase tracking-wide text-slate-400">
        {etiqueta}
      </div>
      <div className="text-sm font-semibold text-slate-700 dark:text-slate-200">
        {valor}
      </div>
    </div>
  );
}

function Aeropuerto({
  codigo,
  ciudad,
  alineacion,
}: {
  codigo: string;
  ciudad: string | null;
  alineacion: "left" | "right";
}) {
  return (
    <div className={alineacion === "right" ? "text-right" : ""}>
      <div className="text-lg font-bold text-slate-800 dark:text-slate-100">
        {codigo}
      </div>
      {ciudad && (
        <div className="max-w-[9rem] truncate text-xs text-slate-400">
          {ciudad}
        </div>
      )}
    </div>
  );
}

export function FichaVuelo({
  avion,
  esFavorito,
  onFavorito,
}: {
  avion: Avion;
  esFavorito: boolean;
  onFavorito: () => void;
}) {
  const [ruta, setRuta] = useState<RutaVuelo | null>(null);
  const [datos, setDatos] = useState<DatosAvion | null>(null);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    let vivo = true;
    setRuta(null);
    setDatos(null);
    setCargando(true);
    const idAvion = avion.matricula ?? avion.id;
    Promise.all([
      avion.callsign ? cargarRuta({ callsign: avion.callsign }) : null,
      cargarAvion({ id: idAvion }),
    ])
      .then(([r, d]) => {
        if (!vivo) return;
        setRuta(r);
        setDatos(d);
      })
      .finally(() => vivo && setCargando(false));
    return () => {
      vivo = false;
    };
  }, [avion.id, avion.callsign, avion.matricula]);

  const progreso: Progreso | null =
    ruta &&
    calcularProgreso(
      ruta.origen,
      ruta.destino,
      { lat: avion.lat, lon: avion.lon },
      avion.velocidadKt,
    );

  const compania = ruta?.compania ?? datos?.propietario ?? null;
  const modelo = avion.modelo ?? datos?.modelo ?? null;
  const tieneRuta = ruta?.origen?.iata && ruta?.destino?.iata;

  return (
    <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-sky-500/30 dark:bg-slate-900 dark:ring-sky-400/20">
      <div className="flex items-start gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-sky-100 text-xl dark:bg-sky-500/15">
          ✈️
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h2 className="truncate text-lg font-bold text-slate-800 dark:text-slate-100">
              {avion.callsign || avion.matricula || avion.id}
            </h2>
          </div>
          <p className="truncate text-sm text-slate-500 dark:text-slate-400">
            {[compania, modelo].filter(Boolean).join(" · ") ||
              (cargando ? "Cargando datos…" : "Vuelo sin datos de compañía")}
          </p>
        </div>
        <button
          type="button"
          onClick={onFavorito}
          aria-pressed={esFavorito}
          title={esFavorito ? "Quitar de favoritos" : "Guardar como favorito"}
          className={`grid h-9 w-9 shrink-0 place-items-center rounded-full text-lg transition active:scale-90 ${
            esFavorito
              ? "bg-amber-100 text-amber-500 dark:bg-amber-400/15"
              : "bg-slate-100 text-slate-400 hover:text-amber-500 dark:bg-slate-800"
          }`}
        >
          {esFavorito ? "★" : "☆"}
        </button>
      </div>

      {/* Ruta y progreso */}
      {tieneRuta && (
        <div className="mt-4">
          <div className="flex items-center justify-between gap-2">
            <Aeropuerto
              codigo={ruta!.origen!.iata!}
              ciudad={ruta!.origen!.ciudad}
              alineacion="left"
            />
            <div className="flex-1 px-1">
              <div className="relative h-1.5 rounded-full bg-slate-200 dark:bg-slate-700">
                <div
                  className="absolute inset-y-0 left-0 rounded-full bg-sky-500"
                  style={{
                    width: `${Math.round((progreso?.fraccion ?? 0) * 100)}%`,
                  }}
                />
                <div
                  className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 text-sm"
                  style={{ left: `${Math.round((progreso?.fraccion ?? 0) * 100)}%` }}
                >
                  ✈️
                </div>
              </div>
            </div>
            <Aeropuerto
              codigo={ruta!.destino!.iata!}
              ciudad={ruta!.destino!.ciudad}
              alineacion="right"
            />
          </div>
          {progreso && (
            <div className="mt-2 flex justify-between text-xs text-slate-400">
              <span>lleva ~{formatoDuracion(progreso.minTranscurridos)}</span>
              <span className="font-medium text-sky-600 dark:text-sky-400">
                faltan ~{formatoDuracion(progreso.minRestantes)}
              </span>
            </div>
          )}
        </div>
      )}

      {!tieneRuta && !cargando && (
        <p className="mt-3 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-400 dark:bg-slate-800/60">
          No hay ruta (salida/destino) publicada para este vuelo.
        </p>
      )}

      {/* Datos en vivo */}
      <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Dato
          etiqueta="Altitud"
          valor={
            avion.enTierra
              ? "En tierra"
              : avion.altitudFt != null
                ? `${avion.altitudFt.toLocaleString("es-ES")} ft`
                : "—"
          }
        />
        <Dato
          etiqueta="Velocidad"
          valor={avion.velocidadKt != null ? `${avion.velocidadKt} kt` : "—"}
        />
        <Dato
          etiqueta="Rumbo"
          valor={avion.rumbo != null ? `${avion.rumbo}°` : "—"}
        />
        <Dato etiqueta="Matrícula" valor={avion.matricula ?? "—"} />
      </div>

      {progreso && (
        <p className="mt-2 text-center text-[11px] text-slate-400">
          Tiempos estimados por distancia y velocidad actual, no horarios
          oficiales.
        </p>
      )}
    </div>
  );
}
