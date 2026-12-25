// El catálogo de cartas: qué se guarda de cada una y cómo se busca. Los datos son de TCGdex
// (https://tcgdex.dev) y cada carta se identifica por el id que le da, como "sv06-130".

/** Una carta en la lista de TCGdex. */
export interface CardBrief {
  id: string;
  localId: string;
  name: string;
  /** Dirección de la foto sin tamaño ni formato (ver cardImageUrl). Algunas cartas no tienen. */
  image?: string;
}

/** Una carta del catálogo, con su nombre en el idioma de la app y en inglés. */
export interface CatalogCard extends CardBrief {
  englishName: string;
  setId: string;
}

export interface CardSet {
  id: string;
  name: string;
  total: number;
  /** Dirección del logotipo, sin formato (ver logoUrl). Muchas expansiones no tienen. */
  logo?: string;
}

/** Un bloque de expansiones, como Escarlata y Púrpura. */
export interface CardSeries {
  id: string;
  name: string;
  setIds: string[];
}

/** Las que no son un bloque sino un cajón de años sueltos: van al final. */
const LOOSE_SERIES = ['pop', 'mc', 'tk', 'misc'];

/**
 * Las expansiones por bloques, del más nuevo al más antiguo. `sets` ya viene en ese orden. Las que no
 * son de ningún bloque conocido salen en uno sin nombre, el último.
 */
export function groupSets<S extends { id: string }>(
  sets: S[],
  series: CardSeries[],
): { id: string; name: string | null; sets: S[] }[] {
  const seriesOf = new Map(series.flatMap((one) => one.setIds.map((id) => [id, one] as const)));
  const groups = new Map<string, { id: string; name: string | null; sets: S[] }>();
  for (const set of sets) {
    const { id, name } = seriesOf.get(set.id) ?? { id: '', name: null };
    const group = groups.get(id);
    if (group) group.sets.push(set);
    else groups.set(id, { id, name, sets: [set] });
  }
  const place = (id: string) => (id === '' ? LOOSE_SERIES.length : LOOSE_SERIES.indexOf(id));
  return [...groups.values()].sort((a, b) => place(a.id) - place(b.id));
}

/** Los tipos de Pokémon y las otras dos clases de carta, como los llama TCGdex en inglés. */
export const POKEMON_TYPES = [
  'Grass',
  'Fire',
  'Water',
  'Lightning',
  'Psychic',
  'Fighting',
  'Darkness',
  'Metal',
  'Dragon',
  'Fairy',
  'Colorless',
] as const;
export type PokemonType = (typeof POKEMON_TYPES)[number];
export const CARD_KINDS = [...POKEMON_TYPES, 'Trainer', 'Energy'] as const;
export type CardKind = (typeof CARD_KINDS)[number];

export const isCardKind = (value: unknown): value is CardKind =>
  CARD_KINDS.includes(value as CardKind);

/** Las cartas de Pokémon TCG Pocket, que no existen en papel: "A1-001", "P-A-003", "B2a-010". */
export function isPocketCard(id: string): boolean {
  return /^(P-[A-Z]|[A-Z]\d+[a-z]?)-/.test(id);
}

export function isPocketSet(id: string): boolean {
  return isPocketCard(`${id}-`);
}

/** Las rarezas de Pocket (diamantes, estrellas, variocolor y corona), en los idiomas de TCGdex. */
export function isPocketRarity(name: string): boolean {
  return /diam[ao]n|étoile|estrella|chromatique|couronne|^(crown|corona)$|^(one|two|three) (star|shiny)$/i.test(
    name,
  );
}

export type ImageSize = 'low.webp' | 'high.webp' | 'high.png';

export const logoUrl = (logo: string) => `${logo}.webp`;

export function cardImageUrl(image: string, size: ImageSize): string {
  return `${image}/${size}`;
}

/** Junta las cartas en el idioma elegido con las inglesas, que están todas, y quita las de Pocket. */
export function mergeCatalog(english: CardBrief[], translated: CardBrief[]): CatalogCard[] {
  const cards = new Map<string, CatalogCard>();
  for (const { id, localId, name, image } of [...english, ...translated]) {
    if (isPocketCard(id)) continue;
    const known = cards.get(id);
    cards.set(id, {
      id,
      localId,
      name,
      image: image ?? known?.image,
      englishName: known?.englishName ?? name,
      setId: id.slice(0, -(localId.length + 1)),
    });
  }
  return [...cards.values()];
}

/** Sin mayúsculas, tildes ni signos, para que "energia" encuentre "Energía" y "n's" encuentre "N's". */
export function searchText(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f'’´`.]/g, '')
    .toLowerCase()
    .replace(/[-–]/g, ' ');
}

/** "007" y "7" son el mismo número. */
const plainNumber = (number: string) => number.toLowerCase().replace(/^0+(?=\w)/, '');

export interface CatalogSearch {
  /** Trozos del nombre (en cualquiera de los dos idiomas), número o expansión, en cualquier orden. */
  text: string;
  setId?: string | null;
  /** Si está, solo salen estas cartas (las de un tipo o una rareza). */
  only?: ReadonlySet<string>[];
}

/** El catálogo listo para buscar en él mientras se escribe. */
export class Catalog {
  private readonly byId: Map<string, CatalogCard>;
  private readonly texts: string[];
  private readonly setName: Map<string, string>;
  readonly cards: CatalogCard[];

  /** `sets`, de la expansión más nueva a la más antigua: en ese orden salen las cartas. */
  constructor(
    cards: CatalogCard[],
    readonly sets: CardSet[],
  ) {
    const order = new Map(sets.map((set, index) => [set.id, index]));
    this.setName = new Map(sets.map((set) => [set.id, set.name]));
    const place = (card: CatalogCard) => order.get(card.setId) ?? sets.length;
    this.cards = [...cards].sort(
      (a, b) => place(a) - place(b) || a.localId.localeCompare(b.localId, 'en', { numeric: true }),
    );
    this.byId = new Map(this.cards.map((card) => [card.id, card]));
    this.texts = this.cards.map((card) =>
      searchText(`${card.name} ${card.englishName} ${this.setNameOf(card)}`),
    );
  }

  get(id: string): CatalogCard | undefined {
    return this.byId.get(id);
  }

  setNameOf(card: { setId: string }): string {
    return this.setName.get(card.setId) ?? card.setId;
  }

  search({ text, setId, only = [] }: CatalogSearch): CatalogCard[] {
    const words = searchText(text).split(/\s+/).filter(Boolean);
    return this.cards.filter((card, index) => {
      if (setId && card.setId !== setId) return false;
      if (!only.every((ids) => ids.has(card.id))) return false;
      const haystack = this.texts[index] ?? '';
      const number = plainNumber(card.localId);
      return words.every((word) =>
        // Un número suelto es el de la carta: "130" no busca dentro de los nombres.
        /^\d+$/.test(word) ? plainNumber(word) === number : haystack.includes(word),
      );
    });
  }
}

/** Precio de Cardmarket en euros. Null donde no hay dato. */
export interface CardPrice {
  low: number | null;
  trend: number | null;
  average: number | null;
}

export interface MarketData {
  /** Cuándo lo actualizó Cardmarket. */
  updated: string;
  /** El número de producto, para enlazar a la carta exacta. */
  productId: number | null;
  normal: CardPrice;
  /** El de la versión reverse, si la carta la tiene. */
  reverse: CardPrice | null;
}

/** La ficha de una carta tal como llega de TCGdex. Solo lo que se usa, y todo puede faltar. */
export interface TcgdexCard extends CardBrief {
  category?: string;
  rarity?: string;
  illustrator?: string;
  hp?: number;
  types?: string[];
  stage?: string;
  evolveFrom?: string;
  effect?: string;
  trainerType?: string;
  regulationMark?: string;
  legal?: { standard?: boolean; expanded?: boolean };
  abilities?: { type?: string; name?: string; effect?: string }[];
  attacks?: { cost?: string[]; name?: string; effect?: string; damage?: number | string }[];
  set: { id: string; name: string; cardCount?: { official?: number; total?: number } };
  variants?: Partial<Record<'normal' | 'reverse' | 'holo' | 'firstEdition', boolean>>;
  pricing?: { cardmarket?: Record<string, unknown> | null };
}

/** El precio de una carta, o null si TCGdex no lo tiene. */
export function readMarket(card: Pick<TcgdexCard, 'pricing' | 'variants'>): MarketData | null {
  const data = card.pricing?.cardmarket;
  if (!data) return null;
  // Cardmarket pone 0 cuando no hay ventas.
  const amount = (key: string) => {
    const value = data[key];
    return typeof value === 'number' && value > 0 ? value : null;
  };
  const price = (suffix: string): CardPrice | null => {
    const found = {
      low: amount(`low${suffix}`),
      trend: amount(`trend${suffix}`),
      average: amount(`avg30${suffix}`) ?? amount(`avg${suffix}`),
    };
    return Object.values(found).some((value) => value !== null) ? found : null;
  };
  const normal = price('');
  // Los precios "holo" de Cardmarket son los de la versión reverse de una carta normal.
  const reverse = card.variants?.normal && card.variants.reverse ? price('-holo') : null;
  if (!normal && !reverse) return null;
  return {
    updated: typeof data.updated === 'string' ? data.updated : '',
    productId: typeof data.idProduct === 'number' ? data.idProduct : null,
    normal: normal ?? { low: null, trend: null, average: null },
    reverse,
  };
}

/** Lo que se toma como valor de una carta. */
export function priceValue(price: CardPrice | null | undefined): number | null {
  return price ? (price.trend ?? price.average ?? price.low) : null;
}

/** Los idiomas que tiene la página de Cardmarket. */
const MARKET_LANGUAGES = ['es', 'en', 'de', 'fr', 'it'];

/** La carta en Cardmarket: la exacta si se sabe su número de producto y, si no, la búsqueda. */
export function cardmarketUrl(
  card: { englishName: string; productId?: number | null },
  language: string,
): string {
  const site = MARKET_LANGUAGES.includes(language) ? language : 'en';
  const base = `https://www.cardmarket.com/${site}/Pokemon/Products`;
  return card.productId
    ? `${base}?idProduct=${card.productId}`
    : `${base}/Search?searchString=${encodeURIComponent(card.englishName)}`;
}
