// El catálogo de cartas en este navegador. La lista entera (nombres, números y fotos) se baja cada
// tres días, así que se busca al instante y también sin conexión; las fichas, con su precio, se guardan
// unas horas. Va en su propia base de datos porque no es de ninguna cuenta.

import {
  type CardBrief,
  type CardSeries,
  type CardKind,
  type CardSet,
  Catalog,
  isPocketCard,
  isPocketRarity,
  isPocketSet,
  mergeCatalog,
  priceValue,
  readMarket,
  type TcgdexCard,
} from '@pokehub/domain/catalog';
import type { SetVariants } from '@pokehub/domain/cardList';
import Dexie, { type EntityTable } from 'dexie';
import { type Language, useLanguage } from '../i18n';
import { setLogo } from './setLogos';
import { setIdByCode, tcgdex, TcgdexError } from './tcgdex';
import { type Async, useAsync } from './useAsync';

const HOUR = 3_600_000;
const CATALOG_AGE = 3 * 24 * HOUR;
const CARD_AGE = 12 * HOUR;
const PRICE_AGE = 24 * HOUR;
/** Cuántas fichas se guardan; de más, se quitan las más antiguas. */
const MAX_CARDS = 3000;

interface Saved {
  key: string;
  savedAt: number;
  value: unknown;
}

class CatalogDatabase extends Dexie {
  lists!: EntityTable<Saved, 'key'>;
  cards!: EntityTable<Saved, 'key'>;
  prices!: EntityTable<Saved, 'key'>;

  constructor() {
    super('catalogo-cartas');
    this.version(1).stores({ lists: 'key', cards: 'key, savedAt', prices: 'key' });
  }
}

const store = new CatalogDatabase();

/**
 * Lo guardado si aún vale; si no, lo pide y lo guarda. Si TCGdex no responde, sirve lo guardado aunque
 * sea viejo.
 */
async function saved<T>(
  table: 'lists' | 'cards' | 'prices',
  key: string,
  age: number,
  load: () => Promise<T>,
): Promise<T> {
  // Sin IndexedDB (modo privado estricto) se pide cada vez.
  const known = await store[table].get(key).catch(() => undefined);
  if (known && Date.now() - known.savedAt < age) return known.value as T;
  try {
    const value = await load();
    await store[table].put({ key, savedAt: Date.now(), value }).catch(() => undefined);
    return value;
  } catch (error) {
    if (known) return known.value as T;
    throw error;
  }
}

const loaded = new Map<string, Promise<unknown>>();

/** Hace `load` una sola vez mientras la app está abierta, salvo que falle. */
function once<T>(key: string, load: () => Promise<T>): Promise<T> {
  let pending = loaded.get(key) as Promise<T> | undefined;
  if (!pending) {
    pending = load();
    loaded.set(key, pending);
    pending.catch(() => loaded.delete(key));
  }
  return pending;
}

const listOf = (path: string) =>
  saved('lists', path, CATALOG_AGE, async () =>
    (await tcgdex<CardBrief[]>(path)).filter((card) => !isPocketCard(card.id)),
  );

interface SetBrief {
  id: string;
  name: string;
  cardCount?: { total?: number };
  logo?: string;
}

const NEWEST_FIRST = 'sort:field=releaseDate&sort:order=DESC';

const setsOf = (language: string) =>
  saved('lists', `${language}/sets`, CATALOG_AGE, () =>
    tcgdex<SetBrief[]>(`${language}/sets?${NEWEST_FIRST}`),
  );

export function loadCatalog(language: Language): Promise<Catalog> {
  return once(`catalog|${language}`, async () => {
    const [english, translated, englishSets, sets] = await Promise.all([
      listOf('en/cards'),
      language === 'en' ? [] : listOf(`${language}/cards`),
      setsOf('en'),
      language === 'en' ? [] : setsOf(language),
    ]);
    const translatedSets = new Map(sets.map((set) => [set.id, set]));
    const englishLogos = new Map(englishSets.map((set) => [set.id, set.logo]));
    const tcgdexLogo = (id: string) => translatedSets.get(id)?.logo ?? englishLogos.get(id);
    const all: CardSet[] = englishSets
      .filter((set) => !isPocketSet(set.id))
      .map((set) => ({
        id: set.id,
        name: translatedSets.get(set.id)?.name ?? set.name,
        englishName: set.name,
        total: set.cardCount?.total ?? 0,
        logo: setLogo(set.id, language, tcgdexLogo),
      }));
    return new Catalog(mergeCatalog(english, translated), all);
  });
}

interface SeriesBrief {
  id: string;
  name: string;
}

/** Los bloques de expansiones. TCGdex dice las de cada uno por separado. */
export function loadSeries(language: Language): Promise<CardSeries[]> {
  return saved('lists', `${language}/series|sets`, CATALOG_AGE, async () => {
    const [english, translated] = await Promise.all([
      tcgdex<SeriesBrief[]>('en/series'),
      language === 'en' ? [] : tcgdex<SeriesBrief[]>(`${language}/series`),
    ]);
    const names = new Map(translated.map(({ id, name }) => [id, name]));
    return Promise.all(
      english.map(async ({ id, name }) => {
        const { sets = [] } = await tcgdex<{ sets?: { id: string }[] }>(`en/series/${id}`);
        return { id, name: names.get(id) ?? name, setIds: sets.map((set) => set.id) };
      }),
    );
  });
}

/** Las cartas de un tipo de Pokémon, o las de Entrenador o Energía. */
export function loadKind(kind: CardKind): Promise<Set<string>> {
  const filter = kind === 'Trainer' || kind === 'Energy' ? 'category' : 'types';
  return idsOf(`en/cards?${filter}=eq:${kind}`);
}

/** Los Pokémon Básicos, los únicos con los que se puede empezar una partida. */
export function loadBasics(): Promise<Set<string>> {
  return idsOf('en/cards?stage=eq:Basic');
}

/** Las variantes que existen de cada carta de una expansión. */
export async function loadSetVariants(setId: string): Promise<SetVariants> {
  const ids = (variant: string) =>
    idsOf(`en/cards?set.id=eq:${encodeURIComponent(setId)}&variants.${variant}=true`);
  const [normal, holo, reverse] = await Promise.all([ids('normal'), ids('holo'), ids('reverse')]);
  return { normal, holo, reverse };
}

/** Las rarezas, con el nombre que les da TCGdex en ese idioma. */
export function loadRarities(language: Language): Promise<string[]> {
  return saved('lists', `${language}/rarities`, CATALOG_AGE, async () =>
    (await tcgdex<string[]>(`${language}/rarities`)).filter((name) => !isPocketRarity(name)),
  );
}

export function loadRarity(language: Language, rarity: string): Promise<Set<string>> {
  return idsOf(`${language}/cards?rarity=eq:${encodeURIComponent(rarity)}`);
}

function idsOf(path: string): Promise<Set<string>> {
  return once(path, async () => new Set((await listOf(path)).map((card) => card.id)));
}

/** La ficha de una carta en un idioma o, si no existe en él, en inglés. */
export async function loadCard(id: string, language: Language): Promise<TcgdexCard> {
  const path = `cards/${encodeURIComponent(id)}`;
  const card = await saved('cards', `${language}/${id}`, CARD_AGE, async () => {
    try {
      return await tcgdex<TcgdexCard>(`${language}/${path}`);
    } catch (error) {
      if (language === 'en' || !(error instanceof TcgdexError) || error.status !== 404) throw error;
      return tcgdex<TcgdexCard>(`en/${path}`);
    }
  });
  void trimCards().catch(() => undefined);
  return card;
}

async function trimCards(): Promise<void> {
  const extra = (await store.cards.count()) - MAX_CARDS;
  if (extra > 0) {
    const old = await store.cards.orderBy('savedAt').limit(extra).primaryKeys();
    await store.cards.bulkDelete(old);
  }
}

/** El id de TCGdex de cada código de expansión de TCG Live. Los que no conoce no salen. */
export async function loadSetIds(codes: string): Promise<Map<string, string>> {
  const found = await Promise.all(
    codes
      .split(',')
      .filter(Boolean)
      .map(async (code) => {
        const id = await saved('lists', `set|${code}`, CATALOG_AGE, () => setIdByCode(code));
        return [code, id] as const;
      }),
  );
  return new Map(found.filter((entry): entry is [string, string] => entry[1] !== null));
}

export interface CardValue {
  normal: number | null;
  reverse: number | null;
  /** Su número de producto en Cardmarket. */
  productId: number | null;
}

function loadValue(cardId: string): Promise<CardValue> {
  return saved('prices', cardId, PRICE_AGE, async () => {
    const market = readMarket(await tcgdex<TcgdexCard>(`en/cards/${encodeURIComponent(cardId)}`));
    return {
      normal: priceValue(market?.normal),
      reverse: priceValue(market?.reverse),
      productId: market?.productId ?? null,
    };
  });
}

/** El precio de una carta, sin el resto de su ficha. */
export function useCardValue(cardId: string): Async<CardValue> {
  return useAsync(loadValue, cardId);
}

/** Cuántas fichas se piden a la vez al valorar una colección. */
const PRICE_REQUESTS = 8;

/**
 * El precio de muchas cartas. TCGdex los da de una en una, así que avisa de por dónde va. Las que fallan
 * no salen en el resultado.
 */
export async function loadValues(
  cardIds: string[],
  signal: AbortSignal,
  onProgress: (done: number) => void,
): Promise<Map<string, CardValue>> {
  const values = new Map<string, CardValue>();
  const pending = [...cardIds];
  let done = 0;
  const work = async () => {
    while (!signal.aborted) {
      const cardId = pending.shift();
      if (cardId === undefined) return;
      const value = await loadValue(cardId).catch(() => null);
      if (value) values.set(cardId, value);
      done += 1;
      onProgress(done);
    }
  };
  await Promise.all(Array.from({ length: PRICE_REQUESTS }, work));
  return values;
}

export function useCatalog(): Async<Catalog> {
  return useAsync(loadCatalog, useLanguage());
}

export function useCard(id: string): Async<TcgdexCard> {
  return useAsync(loadCard, id, useLanguage());
}
