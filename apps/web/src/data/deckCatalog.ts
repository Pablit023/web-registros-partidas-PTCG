// Las cartas de un mazo, que llegan de TCG Live con su código de expansión, buscadas en el catálogo.

import { basicEnergyLogName, logNameOf, normalizeCardNumber } from '@pokehub/domain/cardNames';
import type { Catalog } from '@pokehub/domain/catalog';
import { type DeckNeed, deckNeeds } from '@pokehub/domain/collection';
import type { Pick } from '@pokehub/domain/picks';
import type { Deck, DeckCard } from '@pokehub/domain/types';
import { useMemo } from 'react';
import { basicEnergyCardId } from './cardImages';
import { loadSetIds, useCatalog } from './catalog';
import { useAsync } from './useAsync';

export interface DeckMatcher {
  catalog: Catalog;
  /** El id del catálogo de una carta del mazo, o null si no se encuentra. */
  cardIdOf: (card: DeckCard) => string | null;
}

/** Null mientras se carga, o si no se puede hablar con TCGdex. */
export const useDeckMatcher = (cards: DeckCard[]): DeckMatcher | null =>
  useDeckMatching(cards).matcher;

/** Como useDeckMatcher, pero dice también si no se ha podido cargar. */
export function useDeckMatching(cards: DeckCard[]): {
  matcher: DeckMatcher | null;
  failed: boolean;
} {
  const { data: catalog, failed: noCatalog } = useCatalog();
  const codes = [...new Set(cards.map((card) => card.set).filter(Boolean))].sort().join(',');
  const { data: setIds, failed: noSets } = useAsync(loadSetIds, codes);
  const matcher = useMemo((): DeckMatcher | null => {
    if (!catalog || !setIds) return null;
    // La misma carta puede ser "7" en el mazo y "007" en el catálogo.
    const key = (setId: string | undefined, number: string) =>
      `${setId}|${normalizeCardNumber(number)}`;
    const ids = new Map(catalog.cards.map((card) => [key(card.setId, card.localId), card.id]));
    return {
      catalog,
      cardIdOf: (card) => ids.get(key(setIds.get(card.set), card.number)) ?? null,
    };
  }, [catalog, setIds]);
  return { matcher, failed: noCatalog || noSets };
}

/** Las cartas del mazo de las que no hay bastantes copias en la colección. */
export function missingCards(
  deck: Deck,
  { catalog, cardIdOf }: DeckMatcher,
  owned: Map<string, number>,
): (DeckNeed & { cardId: string | null })[] {
  const ownedCards = [...owned].map(([cardId, quantity]) => {
    const card = catalog.get(cardId);
    return { cardId, quantity, names: card ? [card.name, card.englishName] : [] };
  });
  return deckNeeds(
    deck.cards,
    ownedCards,
    cardIdOf,
    (card) => basicEnergyLogName(card.name) !== null,
  )
    .filter((need) => need.owned < need.needed)
    .map((need) => ({ ...need, cardId: cardIdOf(need.card) }));
}

/** Una carta de un mazo, lista para una imagen o un proxy. */
export function pickOf(card: DeckCard, quantity: number, { catalog, cardIdOf }: DeckMatcher): Pick {
  const id = cardIdOf(card);
  const known = id === null ? undefined : catalog.get(id);
  const energy = basicEnergyCardId(card);
  return {
    id: id ?? `${card.set}|${card.number}|${card.name}`,
    name: known?.name ?? logNameOf(card),
    detail: `${card.set} ${card.number}`.trim(),
    // Las Energías básicas recientes no tienen foto: sale la de otra expansión.
    image: known?.image ?? (energy ? catalog.get(energy)?.image : undefined),
    quantity,
  };
}
