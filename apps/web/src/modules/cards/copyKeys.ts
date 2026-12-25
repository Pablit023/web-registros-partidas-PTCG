import { type SetVariants, variantFor } from '@pokehub/domain/cardList';
import type { Catalog } from '@pokehub/domain/catalog';
import type {
  CardCondition,
  CardLanguage,
  CardVariant,
  CollectionKey,
} from '@pokehub/domain/collection';
import { loadSetVariants } from '../../data/catalog';
import { getLanguage } from '../../i18n';

/** Cómo son las copias que se añaden juntas. */
export interface Options {
  /** Null es la habitual de cada carta. */
  variant: CardVariant | null;
  language: CardLanguage;
  condition: CardCondition;
}

export const usualOptions = (): Options => ({
  variant: null,
  language: getLanguage(),
  condition: 'NM',
});

const SETS_AT_ONCE = 6;

/** Da las variantes de la expansión de una carta. */
export type VariantsOf = (cardId: string) => SetVariants | undefined;

/** Pide a TCGdex qué variantes tienen las cartas de las expansiones de estas. */
export async function variantsOfSets(cardIds: string[], catalog: Catalog): Promise<VariantsOf> {
  const setIdOf = (cardId: string) => catalog.get(cardId)?.setId ?? '';
  const setIds = [...new Set(cardIds.map(setIdOf))].filter(Boolean);
  const known = new Map<string, SetVariants>();
  // Una colección entera puede ser de más de cien expansiones: no se piden todas a la vez.
  for (let i = 0; i < setIds.length; i += SETS_AT_ONCE) {
    const some = setIds.slice(i, i + SETS_AT_ONCE);
    const variants = await Promise.all(some.map(loadSetVariants));
    some.forEach((id, index) => known.set(id, variants[index] as SetVariants));
  }
  return (cardId) => known.get(setIdOf(cardId));
}

export function keyFor(cardId: string, options: Options, variantsOf: VariantsOf): CollectionKey {
  const { variant, language, condition } = options;
  return { cardId, variant: variantFor(cardId, variant, variantsOf(cardId)), language, condition };
}
