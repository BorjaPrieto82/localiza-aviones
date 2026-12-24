import type { AdsbAircraft, AdsbResponse } from "./types";

/** Pide una URL del proxy y devuelve la lista `ac`; aborta si tarda demasiado. */
export async function pedir(
  url: string,
  opts?: { fetchImpl?: typeof fetch; timeoutMs?: number },
): Promise<AdsbAircraft[]> {
  const fetchImpl = opts?.fetchImpl ?? fetch;
  const timeoutMs = opts?.timeoutMs ?? 12000;
  const control = new AbortController();
  const temporizador = setTimeout(() => control.abort(), timeoutMs);
  try {
    const res = await fetchImpl(url, {
      headers: { Accept: "application/json" },
      signal: control.signal,
    });
    if (!res.ok) throw new Error(`Proxy HTTP ${res.status}`);
    const json = (await res.json()) as AdsbResponse;
    return json.ac ?? [];
  } finally {
    clearTimeout(temporizador);
  }
}

/** Pide una URL del proxy y devuelve el JSON crudo (o null si falla). */
export async function pedirJson(
  url: string,
  opts?: { fetchImpl?: typeof fetch; timeoutMs?: number },
): Promise<unknown> {
  const fetchImpl = opts?.fetchImpl ?? fetch;
  const timeoutMs = opts?.timeoutMs ?? 12000;
  const control = new AbortController();
  const temporizador = setTimeout(() => control.abort(), timeoutMs);
  try {
    const res = await fetchImpl(url, {
      headers: { Accept: "application/json" },
      signal: control.signal,
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  } finally {
    clearTimeout(temporizador);
  }
}
