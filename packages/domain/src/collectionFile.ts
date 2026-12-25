// La colección en un archivo JSON: el que se exporta de aquí y los que se traen de otras apps, que
// llaman a cada cosa a su manera.

import { type ListLine, type ListMatch, matchCardList } from './cardList';
import type { Catalog, CatalogCard } from './catalog';
import { searchText } from './catalog';
import {
  type CardCondition,
  type CardLanguage,
  type CardVariant,
  CARD_CONDITIONS,
  CARD_LANGUAGES,
  CARD_VARIANTS,
  type CollectionItem,
  MAX_QUANTITY,
} from './collection';

const APP = 'pokehub';
/** El nombre que llevan las copias de seguridad. */
const BACKUP_APP = 'registro-partidas-ptcg';

export interface CollectionFile {
  app: typeof APP;
  type: 'collection';
  version: 1;
  exportedAt: string;
  cards: ExportedCard[];
}

export interface ExportedCard {
  /** El id de TCGdex, como "sv06-130". */
  id: string;
  name?: string;
  setName?: string;
  number?: string;
  variant: CardVariant;
  language: CardLanguage;
  condition: CardCondition;
  quantity: number;
  addedAt: string;
}

/** La colección lista para guardar en un archivo. Sin catálogo, las cartas van solo con su id. */
export function exportCollection(
  items: CollectionItem[],
  catalog: Catalog | undefined,
  exportedAt: string,
): CollectionFile {
  const cards = items.map(({ cardId, variant, language, condition, quantity, addedAt }) => {
    const card = catalog?.get(cardId);
    return {
      id: cardId,
      ...(card && { name: card.name, setName: catalog?.setNameOf(card), number: card.localId }),
      variant,
      language,
      condition,
      quantity,
      addedAt,
    };
  });
  return { app: APP, type: 'collection', version: 1, exportedAt, cards };
}

/** Una carta leída de un archivo. Lo que no dice está a null. */
export interface FileCard {
  /** Cómo enseñarla si no se encuentra. */
  label: string;
  id: string | null;
  name: string;
  /** La expansión como venga: su id, su código o su nombre. */
  sets: string[];
  number: string | null;
  quantity: number;
  variant: CardVariant | null;
  language: CardLanguage | null;
  condition: CardCondition | null;
  addedAt: string | null;
}

type Fields = Map<string, unknown>;

/** Los nombres de campo, sin mayúsculas ni separadores: "Set Code" y "set_code" son lo mismo. */
const plain = (text: string) => searchText(text).replace(/[^a-z0-9]/g, '');

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const fieldsOf = (value: Record<string, unknown>): Fields =>
  new Map(Object.entries(value).map(([key, one]) => [plain(key), one]));

function first(fields: Fields, names: string[]): unknown {
  for (const name of names) {
    const value = fields.get(name);
    if (value !== undefined && value !== null && value !== '') return value;
  }
  return undefined;
}

const textOf = (value: unknown): string =>
  typeof value === 'string' || typeof value === 'number' ? String(value).trim().slice(0, 200) : '';

const ID = ['cardid', 'tcgdexid', 'id'];
const NAME = ['name', 'cardname', 'nombre', 'card', 'carta'];
const SET_CODE = ['setcode', 'setid', 'set', 'expansioncode', 'expansion', 'edition'];
const SET_NAME = ['setname', 'expansionname', 'editionname', 'series'];
const NUMBER = [
  'number',
  'localid',
  'cardnumber',
  'collectornumber',
  'setnumber',
  'numero',
  'num',
  'no',
];
const QUANTITY = ['quantity', 'qty', 'count', 'copies', 'amount', 'cantidad', 'copias', 'owned'];
const VARIANT = ['variant', 'variante', 'finish', 'printing', 'foil', 'version'];
const LANGUAGE = ['language', 'lang', 'idioma'];
const CONDITION = ['condition', 'cardcondition', 'estado'];

const LANGUAGE_NAMES: Record<CardLanguage, string[]> = {
  es: ['spanish', 'espanol', 'sp', 'spa'],
  en: ['english', 'ingles', 'eng', 'us'],
  de: ['german', 'aleman', 'deutsch', 'ger'],
  fr: ['french', 'frances', 'francais', 'fra'],
  it: ['italian', 'italiano', 'ita'],
  pt: ['portuguese', 'portugues', 'ptbr', 'ptpt', 'por'],
  ja: ['japanese', 'japones', 'jp', 'jpn'],
  ko: ['korean', 'coreano', 'kr', 'kor'],
  zh: ['chinese', 'chino', 'cn', 'zhcn', 'zhtw', 'traditionalchinese', 'simplifiedchinese'],
};

const CONDITION_NAMES: Record<CardCondition, string[]> = {
  MT: ['mint', 'm', 'gemmint', 'comonueva'],
  NM: ['nearmint', 'casinueva'],
  EX: ['excellent', 'excelente'],
  GD: ['good', 'buena'],
  LP: ['lightplayed', 'lightlyplayed', 'pocojugada', 'sp', 'slightlyplayed'],
  PL: ['played', 'moderatelyplayed', 'mp', 'jugada'],
  PO: ['poor', 'heavilyplayed', 'hp', 'damaged', 'dmg', 'muygastada'],
};

function named<T extends string>(
  value: unknown,
  known: readonly T[],
  names: Record<T, string[]>,
): T | null {
  const text = plain(textOf(value));
  return known.find((one) => one.toLowerCase() === text || names[one].includes(text)) ?? null;
}

function readVariant(value: unknown): CardVariant | null {
  if (typeof value === 'boolean') return value ? 'holo' : 'normal';
  const text = plain(textOf(value));
  const exact = CARD_VARIANTS.find((one) => one.toLowerCase() === text);
  if (exact) return exact;
  if (/reverse/.test(text)) return 'reverse';
  if (/1st|first/.test(text)) return 'firstEdition';
  if (/^(non|no)(foil|holo)/.test(text) || /regular|normal/.test(text)) return 'normal';
  return /holo|foil/.test(text) ? 'holo' : null;
}

function readCard(raw: Record<string, unknown>): FileCard[] {
  const outer = fieldsOf(raw);
  // Hay apps que ponen la carta dentro: { "quantity": 2, "card": { "id": … } }.
  const inside = first(outer, ['card', 'carta', 'product']);
  const fields = isObject(inside) ? new Map([...outer, ...fieldsOf(inside)]) : outer;
  if (isObject(inside))
    for (const key of QUANTITY) if (outer.has(key)) fields.set(key, outer.get(key));

  const set = first(fields, SET_CODE);
  const setFields = isObject(set) ? fieldsOf(set) : null;
  const sets = setFields
    ? ['id', 'code', 'ptcgocode', 'name'].map((key) => textOf(setFields.get(key)))
    : [textOf(set), textOf(first(fields, SET_NAME))];

  const count = first(fields, QUANTITY);
  const quantity = count === undefined ? 1 : Math.floor(Number(count));
  // Las listas de seguimiento traen también las que no se tienen, con un 0.
  if (!(quantity > 0)) return [];

  const id = textOf(first(fields, ID)) || null;
  const name = textOf(first(fields, NAME));
  // "130/167": el total sobra.
  const number = textOf(first(fields, NUMBER)).replace(/\/.*$/, '') || null;
  if (id === null && name === '' && number === null) return [];
  const added = textOf(first(fields, ['addedat', 'dateadded', 'createdat']));
  const date = new Date(added);
  return [
    {
      label: [name || id, sets.find(Boolean), number].filter(Boolean).join(' '),
      id,
      name,
      sets: [...new Set(sets.filter(Boolean))],
      number,
      quantity: Math.min(quantity, MAX_QUANTITY),
      variant:
        readVariant(first(fields, VARIANT)) ?? (fields.get('reverse') === true ? 'reverse' : null),
      language: named(first(fields, LANGUAGE), CARD_LANGUAGES, LANGUAGE_NAMES),
      condition: named(first(fields, CONDITION), CARD_CONDITIONS, CONDITION_NAMES),
      addedAt: added && !Number.isNaN(date.getTime()) ? date.toISOString() : null,
    },
  ];
}

/**
 * Las cartas de un archivo: el de aquí, una copia de seguridad entera, una lista de cartas de otra app
 * o un objeto de ids con su cantidad. Null si no hay nada que se parezca a unas cartas.
 */
export function readCollectionFile(data: unknown): FileCard[] | null {
  let list: unknown = data;
  if (isObject(data)) {
    const fields = fieldsOf(data);
    list = first(fields, [
      'collection',
      'coleccion',
      'cards',
      'cartas',
      'items',
      'data',
      'products',
    ]);
    if (isObject(list)) return readCollectionFile(list);
    if (list === undefined) {
      const counts = Object.entries(data);
      if (counts.length === 0 || !counts.every(([, n]) => typeof n === 'number')) return null;
      list = counts.map(([id, quantity]) => ({ id, quantity }));
    }
  }
  if (!Array.isArray(list)) return null;
  const cards = (list as unknown[]).filter(isObject).flatMap(readCard);
  return cards.length > 0 || list.length === 0 ? cards : null;
}

/** Si lo ha hecho esta app: una colección exportada o una copia de seguridad. */
export const isOwnFile = (data: unknown): boolean =>
  isObject(data) && (data.app === APP || data.app === BACKUP_APP);

/** Si la API acepta este id de carta. */
export const isCardId = (id: string): boolean => /^[\w.!?%-]{1,40}$/.test(id);

/** "sv06.5-007" y el "sv6pt5-7" de pokemontcg.io son la misma carta. */
const plainId = (id: string) =>
  id
    .toLowerCase()
    .replace(/(\d)pt(?=\d)/g, '$1.')
    .replace(/(^|[^\d.])0+(?=\d)/g, '$1');

export interface FileMatch extends FileCard {
  /** Las cartas que pueden ser, de la más nueva a la más antigua. */
  choices: CatalogCard[];
}

/** Los códigos de expansión que no son un id ni un nombre del catálogo, para buscarlos aparte. */
export function fileCodes(cards: FileCard[], catalog: Catalog): string {
  const known = new Set(
    catalog.sets.flatMap((set) => [
      set.id,
      searchText(set.name),
      searchText(set.englishName ?? ''),
    ]),
  );
  const codes = cards
    .flatMap((card) => card.sets)
    .filter((set) => !known.has(set) && !known.has(searchText(set)))
    .map((set) => set.toUpperCase())
    .filter((set) => /^[A-Z][A-Z0-9]{1,4}(-[A-Z0-9]{1,4})?$/.test(set));
  return [...new Set(codes)].sort().join(',');
}

/** Busca cada carta por su id, por su expansión y número o, si no hay otra cosa, por su nombre. */
export function matchFile(
  cards: FileCard[],
  catalog: Catalog,
  codes: ReadonlyMap<string, string>,
): FileMatch[] {
  const byPlainId = new Map(catalog.cards.map((card) => [plainId(card.id), card]));
  const setIds = new Map(codes);
  for (const set of catalog.sets) {
    if (set.englishName !== undefined) setIds.set(plain(set.englishName), set.id);
    setIds.set(plain(set.name), set.id);
    setIds.set(plainId(set.id), set.id);
  }
  const setIdOf = (set: string) =>
    setIds.get(set.toUpperCase()) ?? setIds.get(plainId(set)) ?? setIds.get(plain(set));

  const pending: { index: number; line: ListLine }[] = [];
  const found = cards.map((card, index): FileMatch => {
    const exact = card.id === null ? undefined : byPlainId.get(plainId(card.id));
    if (exact) return { ...card, choices: [exact] };
    const set = card.sets.find((one) => setIdOf(one) !== undefined) ?? null;
    const { name, number, quantity, label } = card;
    pending.push({ index, line: { line: label, quantity, name, code: set, number } });
    return { ...card, choices: [] };
  });
  const bySet = new Map(
    pending.flatMap(({ line: { code } }) => {
      const id = code === null ? undefined : setIdOf(code);
      return code !== null && id !== undefined ? [[code, id] as const] : [];
    }),
  );
  const matches: ListMatch[] = matchCardList(
    pending.map(({ line }) => line),
    catalog,
    bySet,
  );
  pending.forEach(({ index, line }, i) => {
    const card = found[index];
    if (!card) return;
    const choices = matches[i]?.choices ?? [];
    // Sabiendo la expansión, las del mismo nombre de otras expansiones no valen si está en ella.
    const setId = line.code === null ? undefined : bySet.get(line.code);
    const same = choices.filter((choice) => choice.setId === setId);
    found[index] = { ...card, choices: same.length > 0 ? same : choices };
  });
  return found;
}
