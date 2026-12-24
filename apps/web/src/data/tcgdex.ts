// La API pública de TCGdex (https://tcgdex.dev): de aquí salen las fotos, las traducciones, la
// búsqueda y los precios. El navegador la llama directamente y no le manda nada de la cuenta.

import { SET_CODE_ALIASES } from '@pokehub/domain/cardNames';
import type { CardBrief } from '@pokehub/domain/catalog';

const API = 'https://api.tcgdex.net/v2';
const TIMEOUT_MS = 20_000;

export type Fetch = (url: string) => Promise<Response>;

export const browserFetch: Fetch = (url) =>
  fetch(url, { credentials: 'omit', signal: AbortSignal.timeout(TIMEOUT_MS) });

export class TcgdexError extends Error {
  /** El código de la respuesta, o null si no la ha habido. */
  constructor(readonly status: number | null) {
    super(`TCGdex: ${status ?? 'sin respuesta'}`);
  }
}

/** Pide algo a TCGdex, como `es/sets`. Lanza TcgdexError si no responde bien. */
export async function tcgdex<T>(path: string, fetchFn: Fetch = browserFetch): Promise<T> {
  let response: Response;
  try {
    response = await fetchFn(`${API}/${path}`);
  } catch {
    throw new TcgdexError(null);
  }
  if (!response.ok) throw new TcgdexError(response.status);
  try {
    return (await response.json()) as T;
  } catch {
    throw new TcgdexError(response.status);
  }
}

/** Lo ya pedido, mientras la app está abierta. Lo que falla se vuelve a pedir la próxima vez. */
const cache = new Map<string, Promise<unknown>>();

function once<T>(key: string, load: () => Promise<T>): Promise<T> {
  let pending = cache.get(key) as Promise<T> | undefined;
  if (!pending) {
    pending = load();
    cache.set(key, pending);
    pending.catch(() => cache.delete(key));
  }
  return pending;
}

/** El id de TCGdex de una expansión a partir del código de TCG Live, como TWM. Null si no la tiene. */
export function setIdByCode(code: string, fetchFn?: Fetch): Promise<string | null> {
  return once(`id|${code}`, async () => {
    const official = encodeURIComponent(SET_CODE_ALIASES[code] ?? code);
    const found = await tcgdex<{ id: string }[]>(
      `es/sets?abbreviation.official=${official}`,
      fetchFn,
    );
    return found[0]?.id ?? null;
  });
}

/** Las cartas de una expansión en un idioma. */
export function setCards(setId: string, language: string, fetchFn?: Fetch): Promise<CardBrief[]> {
  return once(`cards|${language}|${setId}`, async () => {
    const path = `${language}/sets/${encodeURIComponent(setId)}`;
    return (await tcgdex<{ cards?: CardBrief[] }>(path, fetchFn)).cards ?? [];
  });
}

/** Solo para los tests. */
export function clearTcgdexCache(): void {
  cache.clear();
}
