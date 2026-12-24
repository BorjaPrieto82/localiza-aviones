"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { FichaVuelo } from "@/components/FichaVuelo";
import { ListaAviones } from "@/components/ListaAviones";
import type { Punto, Trayecto } from "@/components/MapaAviones";
import { ThemeToggle } from "@/components/ThemeToggle";
import { buscarVuelo, cargarAviones, cargarPorHex } from "@/lib/adsb/cargar";
import { destacadoPrimero } from "@/lib/adsb/orden";
import {
  alternarFavorito,
  esFavorito as estaEnFav,
  guardarFavoritos,
  leerFavoritos,
} from "@/lib/adsb/favoritos";
import type { Avion, Fav } from "@/lib/adsb/types";

const MapaAviones = dynamic(
  () => import("@/components/MapaAviones").then((m) => m.MapaAviones),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full items-center justify-center text-sm text-slate-400">
        Cargando mapa…
      </div>
    ),
  },
);

type Modo = "cerca" | "vuelo" | "favoritos";
type Estado = "cargando" | "error" | "ok";

const DEFECTO: Punto = { lat: 43.3619, lon: -5.8494 }; // Oviedo
const RADIOS_NM = [25, 50, 100, 250];

export default function Home() {
  const [modo, setModo] = useState<Modo>("cerca");

  // --- Modo "cerca de mí" ---
  const [centro, setCentro] = useState<Punto>(DEFECTO);
  const [distNm, setDistNm] = useState(100);
  const [aviones, setAviones] = useState<Avion[]>([]);
  const [estado, setEstado] = useState<Estado>("cargando");
  const [auto, setAuto] = useState(true);

  // --- Modo "buscar vuelo" ---
  const [texto, setTexto] = useState("");
  const [buscando, setBuscando] = useState(false);
  const [resultado, setResultado] = useState<Avion[] | null>(null);
  const [ultimaBusqueda, setUltimaBusqueda] = useState("");

  // --- Favoritos (persisten en localStorage) ---
  const [favoritos, setFavoritos] = useState<Fav[]>([]);
  const [favLive, setFavLive] = useState<Record<string, Avion>>({});
  const [favEstado, setFavEstado] = useState<Estado>("cargando");

  const [destacadoId, setDestacadoId] = useState<string | undefined>();
  const [trayecto, setTrayecto] = useState<Trayecto | null>(null);

  // Al cambiar de avión seleccionado, ocultamos la línea hasta que la ficha
  // cargue y confirme la ruta del nuevo.
  useEffect(() => {
    setTrayecto(null);
  }, [destacadoId]);

  useEffect(() => {
    setFavoritos(leerFavoritos());
  }, []);

  const refrescar = useCallback(() => {
    let cancelado = false;
    // Solo mostramos "cargando"/"error" si aún no hay datos; en los refrescos
    // siguientes mantenemos la lista en pantalla (sin parpadeo).
    setEstado((e) => (e === "ok" ? "ok" : "cargando"));
    cargarAviones({ centro, distNm })
      .then((d) => {
        if (!cancelado) {
          setAviones(d);
          setEstado("ok");
        }
      })
      .catch(() => !cancelado && setEstado((e) => (e === "ok" ? "ok" : "error")));
    return () => {
      cancelado = true;
    };
  }, [centro, distNm]);

  useEffect(() => {
    if (modo !== "cerca") return;
    const cancelar = refrescar();
    return cancelar;
  }, [modo, refrescar]);

  useEffect(() => {
    if (modo === "cerca" && "geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        (p) => setCentro({ lat: p.coords.latitude, lon: p.coords.longitude }),
        () => {},
        { timeout: 8000 },
      );
    }
  }, [modo]);

  // Carga de favoritos en vivo (por hex) al abrir la pestaña.
  const cargarFav = useCallback(() => {
    let cancelado = false;
    setFavEstado((e) => (e === "ok" ? "ok" : "cargando"));
    Promise.all(
      favoritos.map((f) =>
        cargarPorHex({ hex: f.hex })
          .then((l) => [f.hex, l[0] ?? null] as const)
          .catch(() => [f.hex, null] as const),
      ),
    ).then((pares) => {
      if (cancelado) return;
      const vivos: Record<string, Avion> = {};
      for (const [hex, a] of pares) if (a) vivos[hex] = a;
      setFavLive(vivos);
      setFavEstado("ok");
    });
    return () => {
      cancelado = true;
    };
  }, [favoritos]);

  useEffect(() => {
    if (modo !== "favoritos") return;
    return cargarFav();
  }, [modo, cargarFav]);

  // Repite la última búsqueda para refrescar los datos del vuelo seguido.
  const rebuscar = useCallback(() => {
    if (!ultimaBusqueda) return;
    buscarVuelo({ valor: ultimaBusqueda })
      .then((lista) => {
        if (lista.length > 0) setResultado(lista);
      })
      .catch(() => {});
  }, [ultimaBusqueda]);

  // Refresco del modo activo: corrige la posición real y actualiza velocidad,
  // altitud, rumbo, etc. El deslizamiento del mapa suaviza entre refrescos.
  const refModo = useRef<() => void>(() => {});
  useEffect(() => {
    refModo.current = () => {
      if (modo === "cerca") refrescar();
      else if (modo === "vuelo") rebuscar();
      else cargarFav();
    };
  }, [modo, refrescar, rebuscar, cargarFav]);

  // Cada 15 s mientras la pestaña esté visible (en pausa si no, para cuidar el
  // límite diario de peticiones de adsb.lol).
  useEffect(() => {
    if (!auto) return;
    let id: ReturnType<typeof setInterval> | null = null;
    const parar = () => {
      if (id !== null) {
        clearInterval(id);
        id = null;
      }
    };
    const arrancar = () => {
      if (id === null && document.visibilityState === "visible") {
        id = setInterval(() => refModo.current(), 15000);
      }
    };
    const onVis = () => {
      if (document.visibilityState === "visible") {
        refModo.current();
        arrancar();
      } else {
        parar();
      }
    };
    arrancar();
    document.addEventListener("visibilitychange", onVis);
    return () => {
      parar();
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [auto]);

  async function lanzarBusqueda(e: React.FormEvent) {
    e.preventDefault();
    if (!texto.trim()) return;
    setUltimaBusqueda(texto);
    setBuscando(true);
    setResultado(null);
    setDestacadoId(undefined);
    try {
      const lista = await buscarVuelo({ valor: texto });
      setResultado(lista);
      if (lista.length > 0) setDestacadoId(lista[0].id);
    } catch {
      setResultado([]);
    } finally {
      setBuscando(false);
    }
  }

  function alternar(a: Avion) {
    const fav: Fav = {
      hex: a.id,
      callsign: a.callsign,
      matricula: a.matricula,
    };
    setFavoritos((prev) => {
      const siguiente = alternarFavorito(fav, prev);
      guardarFavoritos(siguiente);
      return siguiente;
    });
  }

  // Lista mostrada en el mapa y de la que sale la ficha, según el modo.
  const listaActiva: Avion[] = useMemo(() => {
    if (modo === "cerca") return aviones;
    if (modo === "vuelo") return resultado ?? [];
    return Object.values(favLive);
  }, [modo, aviones, resultado, favLive]);

  const seleccionado = useMemo(
    () => listaActiva.find((a) => a.id === destacadoId) ?? null,
    [listaActiva, destacadoId],
  );

  const pill = (activo: boolean) =>
    `rounded-full px-4 py-1.5 text-sm font-semibold transition ${
      activo
        ? "bg-white text-sky-700 shadow-sm"
        : "text-white/80 hover:text-white"
    }`;

  const selectCls =
    "rounded-lg border border-black/10 bg-white px-2.5 py-1.5 text-sm font-medium text-slate-700 shadow-sm outline-none focus:ring-2 focus:ring-sky-500 dark:border-white/15 dark:bg-slate-800 dark:text-slate-100";

  const ficha = seleccionado && (
    <div className="mt-4">
      <FichaVuelo
        avion={seleccionado}
        esFavorito={estaEnFav(seleccionado.id, favoritos)}
        onFavorito={() => alternar(seleccionado)}
        onRuta={(r) => {
          const o = r?.ruta.origen;
          const d = r?.ruta.destino;
          if (
            o?.lat != null &&
            o?.lon != null &&
            d?.lat != null &&
            d?.lon != null
          ) {
            setTrayecto({
              origen: { lat: o.lat, lon: o.lon },
              destino: { lat: d.lat, lon: d.lon },
            });
          } else {
            setTrayecto(null);
          }
        }}
      />
    </div>
  );

  return (
    <div className="min-h-full pb-24">
      <header className="bg-gradient-to-br from-sky-600 via-cyan-500 to-blue-600 text-white shadow-lg">
        <div className="mx-auto max-w-2xl px-4 pb-10 pt-7">
          <div className="flex items-center gap-3">
            <span className="grid h-11 w-11 place-items-center rounded-2xl bg-white/15 text-2xl backdrop-blur">
              ✈️
            </span>
            <div className="min-w-0">
              <h1 className="text-2xl font-bold tracking-tight">
                Localiza Aviones
              </h1>
              <p className="text-sm text-sky-50/90">
                Aviones volando ahora mismo, sobre el mapa.
              </p>
            </div>
            <div className="ml-auto self-start">
              <ThemeToggle />
            </div>
          </div>
          <div className="mt-4 inline-flex flex-wrap gap-1 rounded-full bg-white/15 p-1 backdrop-blur">
            <button
              type="button"
              className={pill(modo === "cerca")}
              onClick={() => setModo("cerca")}
            >
              📍 Cerca de mí
            </button>
            <button
              type="button"
              className={pill(modo === "vuelo")}
              onClick={() => setModo("vuelo")}
            >
              🔎 Buscar vuelo
            </button>
            <button
              type="button"
              className={pill(modo === "favoritos")}
              onClick={() => setModo("favoritos")}
            >
              ★ Favoritos{favoritos.length > 0 ? ` (${favoritos.length})` : ""}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-4">
        <section className="-mt-5 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-black/5 dark:bg-slate-900 dark:ring-white/10">
          {modo === "cerca" && (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if ("geolocation" in navigator)
                      navigator.geolocation.getCurrentPosition(
                        (p) =>
                          setCentro({
                            lat: p.coords.latitude,
                            lon: p.coords.longitude,
                          }),
                        () => {},
                        { timeout: 8000 },
                      );
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full bg-sky-600 px-3.5 py-1.5 text-sm font-semibold text-white shadow-sm transition hover:bg-sky-700 active:scale-95"
                >
                  📍 Mi ubicación
                </button>
                <label className="inline-flex items-center gap-1.5 text-sm text-slate-500 dark:text-slate-400">
                  Radio
                  <select
                    value={distNm}
                    onChange={(e) => setDistNm(Number(e.target.value))}
                    className={selectCls}
                  >
                    {RADIOS_NM.map((r) => (
                      <option key={r} value={r} className="text-black">
                        {r} NM
                      </option>
                    ))}
                  </select>
                </label>
                <button
                  type="button"
                  onClick={refrescar}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-black/10 px-2.5 py-1.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50 dark:border-white/15 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  ⟳ Actualizar
                </button>
                <label className="inline-flex cursor-pointer items-center gap-1.5 text-sm text-slate-500 dark:text-slate-400">
                  <input
                    type="checkbox"
                    checked={auto}
                    onChange={(e) => setAuto(e.target.checked)}
                    className="accent-sky-600"
                  />
                  Tiempo real
                </label>
              </div>
              <p className="mt-2.5 text-xs text-slate-400">
                Toca el mapa para elegir el punto. Aviones a{" "}
                <strong className="text-sky-600 dark:text-sky-400">
                  {distNm} NM
                </strong>{" "}
                alrededor, ordenados por cercanía.
              </p>
            </>
          )}
          {modo === "vuelo" && (
            <>
              <form onSubmit={lanzarBusqueda} className="flex gap-2">
                <input
                  value={texto}
                  onChange={(e) => setTexto(e.target.value)}
                  placeholder="Vuelo (RYR89G8) o matrícula (EC-NIK)"
                  className="min-w-0 flex-1 rounded-lg border border-black/10 bg-white px-3 py-2 text-sm text-slate-700 shadow-sm outline-none focus:ring-2 focus:ring-sky-500 dark:border-white/15 dark:bg-slate-800 dark:text-slate-100"
                />
                <button
                  type="submit"
                  className="shrink-0 rounded-lg bg-sky-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-sky-700 active:scale-95"
                >
                  Buscar
                </button>
              </form>
              <p className="mt-2.5 text-xs text-slate-400">
                Solo aparecen aviones que estén <strong>en el aire ahora</strong>{" "}
                y emitiendo su señal. Prueba con el número de vuelo o la
                matrícula.
              </p>
            </>
          )}
          {modo === "favoritos" && (
            <p className="text-xs text-slate-400">
              Tus vuelos guardados. Siguen aquí aunque cierres el navegador,
              hasta que quites la estrella. Al abrir esta pestaña se comprueba
              cuáles están en el aire ahora.
            </p>
          )}
        </section>

        <div className="relative mt-4 h-72 overflow-hidden rounded-2xl shadow-sm ring-1 ring-black/5 dark:ring-white/10">
          <MapaAviones
            aviones={listaActiva}
            centro={modo === "cerca" ? centro : null}
            radioNm={distNm}
            destacadoId={destacadoId}
            mostrarRadio={modo === "cerca"}
            trayecto={trayecto}
            onPick={modo === "cerca" ? setCentro : undefined}
            onElegirAvion={(a) => setDestacadoId(a.id)}
          />
        </div>

        {ficha}

        {modo === "cerca" && (
          <>
            {estado === "cargando" && (
              <p className="py-10 text-center text-sm text-slate-400">
                Buscando aviones…
              </p>
            )}
            {estado === "error" && (
              <p className="py-10 text-center text-sm text-red-600">
                No se pudieron cargar los datos. El servicio puede estar
                saturado; inténtalo de nuevo en un momento.
              </p>
            )}
            {estado === "ok" && aviones.length === 0 && (
              <p className="py-10 text-center text-sm text-slate-400">
                No hay aviones a {distNm} NM de aquí ahora mismo. Prueba a
                ampliar el radio o mover el punto.
              </p>
            )}
            {estado === "ok" && aviones.length > 0 && (
              <div className="mt-4">
                <p className="mb-2 text-xs text-slate-400">
                  {aviones.length}{" "}
                  {aviones.length === 1 ? "avión" : "aviones"}
                </p>
                <ListaAviones
                  aviones={destacadoPrimero(aviones, destacadoId)}
                  destacadoId={destacadoId}
                  onElegir={(a) => setDestacadoId(a.id)}
                />
              </div>
            )}
          </>
        )}

        {modo === "vuelo" && (
          <>
            {buscando && (
              <p className="py-10 text-center text-sm text-slate-400">
                Buscando el vuelo…
              </p>
            )}
            {!buscando && resultado !== null && resultado.length === 0 && (
              <p className="py-10 text-center text-sm text-slate-500">
                No encontramos ese vuelo en el aire ahora mismo. Puede que haya
                aterrizado, no haya despegado aún, o no se reciba su señal.
              </p>
            )}
            {!buscando && resultado && resultado.length > 0 && (
              <div className="mt-4">
                <ListaAviones
                  aviones={destacadoPrimero(resultado, destacadoId)}
                  destacadoId={destacadoId}
                  onElegir={(a) => setDestacadoId(a.id)}
                />
              </div>
            )}
          </>
        )}

        {modo === "favoritos" && (
          <div className="mt-4">
            {favoritos.length === 0 && (
              <p className="py-10 text-center text-sm text-slate-400">
                Aún no tienes favoritos. Abre un vuelo y pulsa la estrella ☆
                para guardarlo aquí.
              </p>
            )}
            {favoritos.length > 0 && (
              <ul className="space-y-2">
                {favoritos.map((f) => {
                  const vivo = favLive[f.hex];
                  const activo = f.hex === destacadoId;
                  return (
                    <li
                      key={f.hex}
                      className={`flex items-center gap-3 rounded-xl border p-3 transition ${
                        activo
                          ? "border-sky-400 bg-sky-50 dark:border-sky-500/40 dark:bg-sky-500/10"
                          : "border-black/5 bg-white dark:border-white/10 dark:bg-slate-900"
                      }`}
                    >
                      <button
                        type="button"
                        disabled={!vivo}
                        onClick={() => vivo && setDestacadoId(f.hex)}
                        className="flex min-w-0 flex-1 items-center gap-3 text-left disabled:cursor-default"
                      >
                        <span
                          className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg text-lg ${
                            vivo
                              ? "bg-sky-100 dark:bg-sky-500/15"
                              : "bg-slate-100 dark:bg-slate-800"
                          }`}
                        >
                          ✈️
                        </span>
                        <div className="min-w-0">
                          <div className="truncate text-sm font-semibold text-slate-700 dark:text-slate-200">
                            {f.callsign || f.matricula || f.hex}
                          </div>
                          <div className="truncate text-xs text-slate-400">
                            {vivo
                              ? vivo.enTierra
                                ? "En tierra ahora"
                                : `En vuelo · ${
                                    vivo.altitudFt != null
                                      ? `${vivo.altitudFt.toLocaleString("es-ES")} ft`
                                      : "—"
                                  }`
                              : favEstado === "cargando"
                                ? "Comprobando…"
                                : "No está en el aire ahora"}
                          </div>
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          alternar({
                            id: f.hex,
                            callsign: f.callsign,
                            matricula: f.matricula,
                            modelo: null,
                            lat: 0,
                            lon: 0,
                            altitudFt: null,
                            enTierra: false,
                            velocidadKt: null,
                            rumbo: null,
                          })
                        }
                        title="Quitar de favoritos"
                        className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-amber-100 text-lg text-amber-500 transition active:scale-90 dark:bg-amber-400/15"
                      >
                        ★
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        )}

        <footer className="mt-8 text-center text-xs text-slate-400">
          Datos ADS-B de{" "}
          <a
            href="https://adsb.lol"
            className="underline decoration-dotted hover:text-sky-600"
            target="_blank"
            rel="noreferrer"
          >
            adsb.lol
          </a>{" "}
          · compañía y ruta de{" "}
          <a
            href="https://www.adsbdb.com"
            className="underline decoration-dotted hover:text-sky-600"
            target="_blank"
            rel="noreferrer"
          >
            adsbdb
          </a>{" "}
          y{" "}
          <a
            href="https://hexdb.io"
            className="underline decoration-dotted hover:text-sky-600"
            target="_blank"
            rel="noreferrer"
          >
            hexdb
          </a>
          . Solo aviones con transpondedor ADS-B y cobertura de la red; pueden
          faltar militares, privados o zonas sin receptores.
        </footer>
      </main>
    </div>
  );
}
