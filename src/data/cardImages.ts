// Fotos de las cartas, de la API pública de TCGdex (https://tcgdex.dev), igual que la traducción:
// busca la expansión por su código oficial, como TWM, y la carta por su número. Usa la foto en
// español si TCGdex la tiene y, si no, la inglesa. Sin conexión, las cartas se enseñan sin foto.

import { useEffect, useState } from 'react';
import { basicEnergyLogName, normalizeCardNumber, SET_CODE_ALIASES } from '../domain/cardNames';
import type { CardCategory } from '../domain/types';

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

/** Algunas exportaciones ponen "Energy" en vez de la expansión: esas energías son las de SVE. */
const BASIC_ENERGY_NUMBER: Record<string, string> = {
  Planta: '1',
  Fuego: '2',
  Agua: '3',
  Rayo: '4',
  Psíquica: '5',
  Lucha: '6',
  Oscura: '7',
  Metálica: '8',
};

/** Dónde buscar la foto de una carta: código de expansión y número. Null si no se puede saber. */
export function imageLookup(card: CardRef): { set: string; number: string } | null {
  if (card.set && card.number) return { set: card.set, number: normalizeCardNumber(card.number) };
  const energy = basicEnergyLogName(card.name)?.match(/^Energía (\S+) Básica$/)?.[1];
  const number = energy && BASIC_ENERGY_NUMBER[energy];
  return number ? { set: 'SVE', number } : null;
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
  const codes = [...new Set(lookups.map((l) => l.set))];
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
    const url = bySet.get(set)?.get(number);
    if (url) result.set(`${set}|${number}`, url);
  }
  return result;
}

/** La foto de una carta dentro del resultado de `useCardImages`. */
export function imageOf(images: Map<string, string>, card: CardRef): string | undefined {
  const lookup = imageLookup(card);
  return lookup ? images.get(`${lookup.set}|${lookup.number}`) : undefined;
}

/** Carga las fotos de unas cartas. Empieza vacío y se rellena cuando llegan. */
export function useCardImages(cards: CardRef[]): Map<string, string> {
  const [images, setImages] = useState(() => new Map<string, string>());
  const wanted = cards
    .map(imageLookup)
    .filter((l) => l !== null)
    .map((l) => `${l.set}|${l.number}`)
    .sort()
    .join(',');

  useEffect(() => {
    if (!wanted) return;
    let active = true;
    const refs = wanted.split(',').map((key) => {
      const [set = '', number = ''] = key.split('|');
      return { name: '', set, number };
    });
    void loadCardImages(refs).then((loaded) => {
      if (active) setImages(loaded);
    });
    return () => {
      active = false;
    };
  }, [wanted]);

  return images;
}

/** Solo para los tests: vacía la caché de expansiones. */
export function clearCardImageCache(): void {
  setCache.clear();
}
