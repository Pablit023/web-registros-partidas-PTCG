// Fotos de las cartas, de la API pública de TCGdex (https://tcgdex.dev), igual que la traducción:
// busca la expansión por su código oficial, como TWM, y la carta por su número. Usa la foto en
// español si TCGdex la tiene y, si no, la inglesa.
// Las fotos de las cartas de los mazos se descargan al guardar el mazo y se quedan en la base de
// datos local, así que salen aunque no haya conexión. Si falta alguna, se descarga al enseñarla.

import { useEffect, useMemo, useState } from 'react';
import { db } from './db';
import {
  basicEnergyLogName,
  normalizeCardNumber,
  SET_CODE_ALIASES,
} from '@pokehub/domain/cardNames';
import type { CardCategory } from '@pokehub/domain/types';

const API = 'https://api.tcgdex.net/v2';
const STORAGE_PREFIX = 'card-images:v1:';

type Fetch = (url: string) => Promise<Response>;

/** Lo que hace falta de una carta para buscar su foto. Valen las del mazo y los premios. */
export interface CardRef {
  name: string;
  set: string;
  number: string;
  category?: CardCategory;
}

interface SetSummary {
  id: string;
}
interface SetDetail {
  cards?: Array<{ localId: string; image?: string }>;
}

/**
 * TCGdex no tiene fotos de las Energías básicas de Escarlata y Púrpura (SVE) ni de Megaevolución
 * (MEE), así que las 8 Energías básicas usan siempre las de Cenit Supremo (swsh12.5), en español.
 */
const BASIC_ENERGY = 'BASIC';
const BASIC_ENERGY_IMAGE: Record<string, string> = {
  Planta: '152',
  Fuego: '153',
  Agua: '154',
  Rayo: '155',
  Psíquica: '156',
  Lucha: '157',
  Oscura: '158',
  Metálica: '159',
};

function basicEnergyImage(type: string): string | undefined {
  const number = BASIC_ENERGY_IMAGE[type];
  return number && `https://assets.tcgdex.net/es/swsh/swsh12.5/${number}/low.webp`;
}

/** Dónde buscar la foto de una carta: código de expansión y número. Null si no se puede saber. */
export function imageLookup(card: CardRef): { set: string; number: string } | null {
  const energy = basicEnergyLogName(card.name)?.match(/^Energía (\S+) Básica$/)?.[1];
  if (energy && BASIC_ENERGY_IMAGE[energy]) return { set: BASIC_ENERGY, number: energy };
  if (card.set === BASIC_ENERGY) return { set: BASIC_ENERGY, number: card.number };
  if (card.set && card.number) return { set: card.set, number: normalizeCardNumber(card.number) };
  return null;
}

/** Fotos de cada expansión, por número de carta. Se guarda mientras la app está abierta. */
const setCache = new Map<string, Promise<Map<string, string>>>();

function readStored(code: string): Map<string, string> | null {
  try {
    const raw = localStorage.getItem(STORAGE_PREFIX + code);
    return raw ? new Map(Object.entries(JSON.parse(raw) as Record<string, string>)) : null;
  } catch {
    return null;
  }
}

function store(code: string, images: Map<string, string>): void {
  try {
    localStorage.setItem(STORAGE_PREFIX + code, JSON.stringify(Object.fromEntries(images)));
  } catch {
    // Sin almacenamiento, la próxima vez se vuelven a pedir.
  }
}

async function fetchJson<T>(url: string, fetchFn: Fetch): Promise<T> {
  const response = await fetchFn(url);
  if (!response.ok) throw new Error(`TCGdex respondió ${response.status}`);
  return (await response.json()) as T;
}

async function loadSetImages(code: string, fetchFn: Fetch): Promise<Map<string, string>> {
  const stored = readStored(code);
  if (stored) return stored;

  const official = SET_CODE_ALIASES[code] ?? code;
  const found = await fetchJson<SetSummary[]>(
    `${API}/es/sets?abbreviation.official=${encodeURIComponent(official)}`,
    fetchFn,
  );
  const id = found[0]?.id;
  if (!id) return new Map();

  // La inglesa primero, para que la española la sustituya donde exista.
  const details = await Promise.all(
    ['en', 'es'].map((lang) =>
      fetchJson<SetDetail>(`${API}/${lang}/sets/${encodeURIComponent(id)}`, fetchFn).catch(
        (): SetDetail => ({}),
      ),
    ),
  );
  const images = new Map<string, string>();
  for (const detail of details) {
    for (const card of detail.cards ?? []) {
      if (card.image) images.set(normalizeCardNumber(card.localId), `${card.image}/low.webp`);
    }
  }
  if (images.size > 0) store(code, images);
  return images;
}

/** Foto de cada carta, por `set|número`. Las cartas sin foto no salen. */
export async function loadCardImages(
  cards: CardRef[],
  fetchFn: Fetch = (url) => fetch(url),
): Promise<Map<string, string>> {
  const lookups = cards.map(imageLookup).filter((l) => l !== null);
  const codes = [...new Set(lookups.map((l) => l.set))].filter((code) => code !== BASIC_ENERGY);
  const sets = await Promise.all(
    codes.map(async (code) => {
      let set = setCache.get(code);
      if (!set) {
        set = loadSetImages(code, fetchFn);
        setCache.set(code, set);
        set.catch(() => setCache.delete(code));
      }
      return [code, await set.catch(() => new Map<string, string>())] as const;
    }),
  );
  const bySet = new Map(sets);
  const result = new Map<string, string>();
  for (const { set, number } of lookups) {
    const url = set === BASIC_ENERGY ? basicEnergyImage(number) : bySet.get(set)?.get(number);
    if (url) result.set(`${set}|${number}`, url);
  }
  return result;
}

function imageKey(card: CardRef): string | null {
  const lookup = imageLookup(card);
  return lookup ? `${lookup.set}|${lookup.number}` : null;
}

/** Las fotos distintas que necesitan unas cartas, por `set|número`. */
export function cardImageKeys(cards: CardRef[]): string[] {
  return [...new Set(cards.map(imageKey).filter((key) => key !== null))].sort();
}

function refOf(key: string): CardRef {
  const [set = '', number = ''] = key.split('|');
  return { name: '', set, number };
}

/** Descarga las fotos de `keys` que estén en `urls` y las guarda. Devuelve cuántas ha guardado. */
async function storeImages(urls: Map<string, string>, keys: string[], fetchFn: Fetch) {
  const saved = await Promise.all(
    keys.map(async (key) => {
      const url = urls.get(key);
      if (!url) return false;
      try {
        const response = await fetchFn(url);
        if (!response.ok) return false;
        await db.cardImages.put({ key, blob: await response.blob() });
        return true;
      } catch {
        return false;
      }
    }),
  );
  return saved.filter(Boolean).length;
}

/**
 * Guarda en la base de datos local las fotos de unas cartas que aún no estén. Se usa al guardar un
 * mazo. Sin conexión no hace nada: las que falten se descargan la próxima vez que se enseñen.
 */
export async function saveCardImages(
  cards: CardRef[],
  fetchFn: Fetch = (url) => fetch(url),
): Promise<number> {
  try {
    const keys = cardImageKeys(cards);
    const stored = await db.cardImages.bulkGet(keys);
    const missing = keys.filter((_, i) => !stored[i]);
    if (missing.length === 0) return 0;
    const urls = await loadCardImages(missing.map(refOf), fetchFn);
    return await storeImages(urls, missing, fetchFn);
  } catch {
    return 0;
  }
}

/** La foto de una carta dentro del resultado de `useCardImages`. */
export function imageOf(images: Map<string, string>, card: CardRef): string | undefined {
  const key = imageKey(card);
  return key ? images.get(key) : undefined;
}

/**
 * Las fotos de unas cartas: las guardadas en local y, si falta alguna, la descarga y la guarda.
 * Mientras tanto, o si no se puede guardar, usa la foto de TCGdex directamente.
 */
export function useCardImages(cards: CardRef[]): Map<string, string> {
  const [local, setLocal] = useState(() => new Map<string, string>());
  const [remote, setRemote] = useState(() => new Map<string, string>());
  const wanted = cardImageKeys(cards).join(',');

  useEffect(() => {
    if (!wanted) return;
    const keys = wanted.split(',');
    let active = true;
    const created: string[] = [];

    /** Enseña las guardadas y devuelve cuáles son. */
    async function showStored(): Promise<Set<string>> {
      const rows = await db.cardImages.bulkGet(keys);
      if (!active) return new Set(keys);
      const urls = new Map<string, string>();
      for (const row of rows) {
        if (!row) continue;
        const url = URL.createObjectURL(row.blob);
        created.push(url);
        urls.set(row.key, url);
      }
      setLocal(urls);
      return new Set(urls.keys());
    }

    async function load() {
      const stored = await showStored();
      const missing = keys.filter((key) => !stored.has(key));
      if (missing.length === 0) return;
      const urls = await loadCardImages(missing.map(refOf));
      if (!active) return;
      setRemote(urls);
      if ((await storeImages(urls, missing, (url) => fetch(url))) > 0) await showStored();
    }

    load().catch(() => undefined);
    return () => {
      active = false;
      created.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [wanted]);

  return useMemo(() => new Map([...remote, ...local]), [remote, local]);
}

/** Solo para los tests: vacía la caché de expansiones. */
export function clearCardImageCache(): void {
  setCache.clear();
}
