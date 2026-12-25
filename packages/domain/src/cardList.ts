// Listas de cartas escritas a mano o copiadas de otro sitio, para añadir muchas a la vez a la
// colección. Vale una por línea, con su cantidad delante o detrás, y la carta por su expansión y su
// número, por su nombre o por todo a la vez: "4 Dreepy TWM 128", "TWM 128 x2", "Ultra Ball".

import { normalizeCardNumber } from './cardNames';
import { type Catalog, type CatalogCard, searchText } from './catalog';
import { type CardVariant, MAX_QUANTITY } from './collection';

export interface ListLine {
  /** La línea tal como se ha escrito. */
  line: string;
  quantity: number;
  /** Lo que va delante de la expansión, si la hay; si no, delante del número. */
  name: string;
  /** Lo que parece el código de una expansión, como TWM. */
  code: string | null;
  number: string | null;
}

/** "Pokémon: 13" o "Total de cartas: 60", de las listas de TCG Live. */
const HEADING = /:\s*\d*$/;
const COUNT_BEFORE = /^(\d{1,4})\s*[x×]?\s+(?=\S)/i;
const COUNT_AFTER = /\s+[x×]\s*(\d{1,4})$/i;
const SET_AND_NUMBER =
  /^(?:(.*)\s)?([A-Z][A-Z0-9]{1,4}(?:-[A-Z0-9]{1,4})?)[\s-]+([A-Za-z]{0,4}\d+[a-z]?)(?:\/\w+)?$/;
const JUST_NUMBER = /^(.*\S)\s+([A-Za-z]{0,4}\d+[a-z]?)(?:\/\w+)?$/;

export function parseCardList(text: string): ListLine[] {
  return text.split(/\r?\n/).flatMap((raw): ListLine[] => {
    const line = raw.trim();
    // De una hoja de cálculo llegan separadas por tabuladores, comas o punto y coma.
    let rest = line
      .replace(/[\t;,()[\]#"]/g, ' ')
      .replace(/^[*•-]\s*/, '')
      .replace(/\s+/g, ' ')
      .trim();
    if (rest === '' || HEADING.test(rest)) return [];
    const count = COUNT_BEFORE.exec(rest) ?? COUNT_AFTER.exec(rest);
    if (count) rest = rest.replace(count[0], '').trim();
    const quantity = Math.min(Number(count?.[1] ?? 1), MAX_QUANTITY);
    if (quantity === 0) return [];
    const exact = SET_AND_NUMBER.exec(rest);
    if (exact) {
      const [, name = '', code = '', number = ''] = exact;
      return [{ line, quantity, name, code, number }];
    }
    const numbered = JUST_NUMBER.exec(rest);
    if (!numbered) return [{ line, quantity, name: rest, code: null, number: null }];
    const [, name = '', number = ''] = numbered;
    return [{ line, quantity, name, code: null, number }];
  });
}

/** "twm 128": sin mayúsculas puede ser una expansión o un nombre corto. */
const maybeCode = ({ name, code }: ListLine) =>
  code ?? (/^[a-z][a-z0-9]{1,4}$/i.test(name) ? name.toUpperCase() : null);

/** Los códigos de expansión que hay que buscar para entender una lista, separados por comas. */
export function codesOf(lines: ListLine[]): string {
  const codes = lines.map(maybeCode).filter((code) => code !== null);
  return [...new Set(codes)].sort().join(',');
}

export interface ListMatch extends ListLine {
  /** Las cartas que pueden ser, de la más nueva a la más antigua. Sin ninguna, no se ha encontrado. */
  choices: CatalogCard[];
}

/** Busca cada línea en el catálogo. `setIds` da el id de cada código de expansión. */
export function matchCardList(
  lines: ListLine[],
  catalog: Catalog,
  setIds: ReadonlyMap<string, string>,
): ListMatch[] {
  const byNumber = new Map<string, CatalogCard>();
  const byName = new Map<string, CatalogCard[]>();
  for (const card of catalog.cards) {
    byNumber.set(`${card.setId}|${normalizeCardNumber(card.localId)}`, card);
    for (const name of new Set([searchText(card.name), searchText(card.englishName)])) {
      const known = byName.get(name);
      if (known) known.push(card);
      else byName.set(name, [card]);
    }
  }
  const inSet = (code: string | null, number: string | null) => {
    const setId = code === null ? undefined : setIds.get(code);
    return setId === undefined || number === null
      ? undefined
      : byNumber.get(`${setId}|${normalizeCardNumber(number)}`);
  };

  return lines.map((one) => {
    const { name, code, number } = one;
    const exact = inSet(code, number);
    if (exact) return { ...one, choices: [exact] };
    // Sin número, lo que parecía un código puede ser del nombre: "Charizard EX 12", "Porygon 2".
    const withCode = [name, code].filter(Boolean).join(' ');
    for (const tried of [name, withCode, `${withCode} ${number ?? ''}`]) {
      const same = byName.get(searchText(tried).trim());
      if (!same) continue;
      const numbered = same.filter(
        (card) =>
          number !== null && normalizeCardNumber(card.localId) === normalizeCardNumber(number),
      );
      return { ...one, choices: numbered.length > 0 ? numbered : same };
    }
    const short = inSet(maybeCode(one), number);
    return { ...one, choices: short ? [short] : [] };
  });
}

/** Los números de carta de "1-20, 45 45 TG12", con los tramos desplegados. */
export function parseNumbers(text: string): string[] {
  return text
    .split(/[\s,;]+/)
    .filter(Boolean)
    .flatMap((part) => {
      const range = /^(\d{1,3})-(\d{1,3})$/.exec(part);
      if (!range) return [part];
      const [from, to] = [Number(range[1]), Number(range[2])];
      return from > to ? [part] : Array.from({ length: to - from + 1 }, (_, i) => `${from + i}`);
    });
}

/** En qué cartas de una expansión existe cada variante. */
export type SetVariants = Record<'normal' | 'holo' | 'reverse', ReadonlySet<string>>;

/** La variante que se pide o, si la carta no la tiene, la más común de las suyas. */
export function variantFor(
  cardId: string,
  wanted: CardVariant | null,
  known: SetVariants | undefined,
): CardVariant {
  const has = (['normal', 'holo', 'reverse'] as const).filter((one) => known?.[one].has(cardId));
  if (has.length === 0) return wanted ?? 'normal';
  return has.find((one) => one === wanted) ?? has[0] ?? 'normal';
}
