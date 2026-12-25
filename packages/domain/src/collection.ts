// La colección: qué cartas en papel tiene cada persona.

import { searchText } from './catalog';
import type { DeckCard } from './types';

export const CARD_VARIANTS = ['normal', 'holo', 'reverse', 'firstEdition'] as const;
export type CardVariant = (typeof CARD_VARIANTS)[number];

/** El estado, con las siglas de Cardmarket: de como nueva (MT) a muy gastada (PO). */
export const CARD_CONDITIONS = ['MT', 'NM', 'EX', 'GD', 'LP', 'PL', 'PO'] as const;
export type CardCondition = (typeof CARD_CONDITIONS)[number];

/** Los idiomas en los que se imprimen cartas, que son más que los de la app. */
export const CARD_LANGUAGES = ['es', 'en', 'de', 'fr', 'it', 'pt', 'ja', 'ko', 'zh'] as const;
export type CardLanguage = (typeof CARD_LANGUAGES)[number];

export interface CollectionKey {
  /** El id de la carta en el catálogo, como "sv06-130". */
  cardId: string;
  variant: CardVariant;
  language: CardLanguage;
  condition: CardCondition;
}

/** Un montón de copias iguales de una carta. */
export interface CollectionItem extends CollectionKey {
  /** Sale de los demás campos (ver collectionId), así que no puede haber dos montones iguales. */
  id: string;
  quantity: number;
  addedAt: string;
}

export const MAX_QUANTITY = 9_999;

export function collectionId({ cardId, variant, language, condition }: CollectionKey): string {
  return [cardId, variant, language, condition].join('|');
}

/** Cuántas copias hay de cada carta, sumando todos sus montones. */
export function countByCard(items: CollectionItem[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const { cardId, quantity } of items) {
    counts.set(cardId, (counts.get(cardId) ?? 0) + quantity);
  }
  return counts;
}

/** Una carta de la que se tienen copias. `cardIds` son los ids del catálogo. */
export interface OwnedCard {
  cardId: string;
  /** Sus nombres, para emparejarla con las de un mazo. */
  names: string[];
  quantity: number;
}

export interface DeckNeed {
  card: DeckCard;
  needed: number;
  /** Las que se tienen y sirven, como mucho las que hacen falta. */
  owned: number;
  /** De un Pokémon, copias con el mismo nombre pero de otra edición: puede que no sean la misma carta. */
  similar: number;
}

/**
 * Qué cartas de un mazo se tienen. Un Entrenador o una Energía vale de cualquier edición, porque con el
 * mismo nombre es la misma carta. Dos Pokémon con el mismo nombre pueden ser cartas distintas, así que
 * solo cuenta la edición del mazo. Las Energías básicas no se cuentan.
 *
 * `cardIdOf` da el id del catálogo de una carta del mazo, o null si no se conoce.
 */
export function deckNeeds(
  cards: DeckCard[],
  owned: OwnedCard[],
  cardIdOf: (card: DeckCard) => string | null,
  isBasicEnergy: (card: DeckCard) => boolean,
): DeckNeed[] {
  const byId = new Map(owned.map((card) => [card.cardId, card.quantity]));
  const byName = new Map<string, number>();
  for (const { names, quantity } of owned) {
    for (const name of new Set(names.map(searchText))) {
      byName.set(name, (byName.get(name) ?? 0) + quantity);
    }
  }

  const needs = new Map<string, { card: DeckCard; needed: number; cardId: string | null }>();
  for (const card of cards) {
    if (isBasicEnergy(card)) continue;
    const cardId = card.category === 'pokemon' ? cardIdOf(card) : null;
    const key =
      card.category === 'pokemon'
        ? `${card.set}|${card.number}|${card.name}`
        : searchText(card.name);
    const known = needs.get(key);
    needs.set(key, { card, cardId, needed: (known?.needed ?? 0) + card.count });
  }

  return [...needs.values()].map(({ card, cardId, needed }) => {
    const sameName = byName.get(searchText(card.name)) ?? 0;
    if (card.category !== 'pokemon') {
      return { card, needed, owned: Math.min(needed, sameName), similar: 0 };
    }
    const exact = cardId ? (byId.get(cardId) ?? 0) : 0;
    return { card, needed, owned: Math.min(needed, exact), similar: sameName - exact };
  });
}
