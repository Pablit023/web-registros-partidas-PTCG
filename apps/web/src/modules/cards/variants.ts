import type { TcgdexCard } from '@pokehub/domain/catalog';
import {
  CARD_LANGUAGES,
  CARD_VARIANTS,
  type CardLanguage,
  type CardVariant,
  type CollectionKey,
} from '@pokehub/domain/collection';
import { loadCard } from '../../data/catalog';
import { getLanguage } from '../../i18n';

/** Las variantes en las que existe una carta. Si TCGdex no lo sabe, todas. */
export function variantsOf(card: TcgdexCard): CardVariant[] {
  const known = CARD_VARIANTS.filter((variant) => card.variants?.[variant]);
  return known.length > 0 ? known : [...CARD_VARIANTS];
}

/** Una carta como se suele añadir: la variante más común, en el idioma de la app y casi nueva. */
export function usualKey(card: TcgdexCard): CollectionKey {
  const language = getLanguage() as string;
  return {
    cardId: card.id,
    variant: variantsOf(card)[0] ?? 'normal',
    language: CARD_LANGUAGES.includes(language as CardLanguage) ? (language as CardLanguage) : 'en',
    condition: 'NM',
  };
}

export async function usualKeyOf(cardId: string): Promise<CollectionKey> {
  return usualKey(await loadCard(cardId, getLanguage()));
}
