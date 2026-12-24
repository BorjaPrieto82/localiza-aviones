"use client";

import type { Avion } from "@/lib/adsb/types";

function altitud(a: Avion): string {
  if (a.enTierra) return "En tierra";
  if (a.altitudFt === null) return "Alt. —";
  return `${a.altitudFt.toLocaleString("es-ES")} ft`;
}

export function ListaAviones({
  aviones,
  destacadoId,
  onElegir,
}: {
  aviones: Avion[];
  destacadoId?: string;
  onElegir?: (a: Avion) => void;
}) {
  return (
    <ul className="space-y-2">
      {aviones.map((a) => {
        const dest = a.id === destacadoId;
        return (
          <li key={a.id}>
            <button
              type="button"
              onClick={() => onElegir?.(a)}
              className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left transition active:scale-[0.99] ${
                dest
                  ? "border-amber-400 bg-amber-50 dark:border-amber-500/50 dark:bg-amber-500/10"
                  : "border-black/5 bg-white hover:bg-slate-50 dark:border-white/10 dark:bg-slate-900 dark:hover:bg-slate-800"
              }`}
            >
              <span
                className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-sky-100 text-lg dark:bg-sky-500/15"
                aria-hidden
              >
                ✈️
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline gap-2">
                  <span className="truncate font-semibold text-slate-800 dark:text-slate-100">
                    {a.callsign}
                  </span>
                  {a.modelo && (
                    <span className="shrink-0 text-xs text-slate-400">
                      {a.modelo}
                    </span>
                  )}
                </div>
                <div className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
                  {altitud(a)}
                  {a.velocidadKt !== null ? ` · ${a.velocidadKt} kt` : ""}
                  {a.rumbo !== null ? ` · ${a.rumbo}°` : ""}
                  {a.matricula ? ` · ${a.matricula}` : ""}
                </div>
              </div>
              {a.distanciaKm !== undefined && (
                <span className="shrink-0 text-xs font-medium text-sky-600 dark:text-sky-400">
                  {a.distanciaKm} km
                </span>
              )}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
