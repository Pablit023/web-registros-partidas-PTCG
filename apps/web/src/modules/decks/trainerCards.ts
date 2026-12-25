import { cardKey } from '@pokehub/domain/cardNames';
import type { DeckCard } from '@pokehub/domain/types';

export interface TrainerCard {
  key: string;
  count: number;
  card: DeckCard;
}

/** Las cartas del mazo, juntando las líneas que repiten la misma. */
export function trainerCards(cards: DeckCard[]): TrainerCard[] {
  const found = new Map<string, TrainerCard>();
  for (const card of cards) {
    const key = cardKey(card);
    const count = (found.get(key)?.count ?? 0) + card.count;
    found.set(key, { key, count, card });
  }
  return [...found.values()];
}
