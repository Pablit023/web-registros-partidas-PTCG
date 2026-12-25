// Cómo se cuenta a otra persona una partida: sin el rival ni las notas.

import { guessDeckIcons } from '@pokehub/domain/pokemonIcons';
import type { SharedDeck, SharedGame } from '@pokehub/domain/social';
import type { Archetype } from '@pokehub/domain/types';
import { eq, type InferSelectModel } from 'drizzle-orm';
import type { Db } from '../db/client';
import { archetypes, decks, games } from '../db/schema';

/** Lo que se lee de una partida para enseñarla. Ni el rival ni las notas. */
export const SHARED_COLUMNS = {
  playedAt: games.playedAt,
  result: games.result,
  deckId: games.deckId,
  deckName: games.deckName,
  archetypeId: games.archetypeId,
  wentFirst: games.wentFirst,
  turns: games.turns,
};

type GameRow = Pick<InferSelectModel<typeof games>, keyof typeof SHARED_COLUMNS>;

/** Pone a cada partida de alguien los iconos de su mazo y el nombre del mazo rival. */
export function describeGames(
  meta: Archetype[],
  ownDecks: { id: string; cards: SharedDeck['cards']; icons: string[] | null }[],
): (row: GameRow) => SharedGame {
  const archetypeById = new Map(meta.map((archetype) => [archetype.id, archetype]));
  const deckById = new Map(ownDecks.map((deck) => [deck.id, deck]));
  const iconsByDeck = new Map<string, string[]>();
  const iconsOf = (id: string) => {
    const known = iconsByDeck.get(id);
    if (known) return known;
    const deck = deckById.get(id);
    const icons = deck ? deckIcons(deck, meta) : [];
    iconsByDeck.set(id, icons);
    return icons;
  };
  return ({ deckId, archetypeId, playedAt, result, deckName, wentFirst, turns }) => {
    const archetype = archetypeId ? archetypeById.get(archetypeId) : undefined;
    return {
      playedAt: new Date(playedAt).toISOString(),
      result,
      deckName,
      deckIcons: deckId ? iconsOf(deckId) : [],
      opponentDeck: archetype ? { name: archetype.name, icons: archetype.icons ?? [] } : null,
      wentFirst,
      turns,
    };
  };
}

export function readDeckIcons(db: Db, ownerId: string) {
  return db
    .select({ id: decks.id, cards: decks.cards, icons: decks.icons })
    .from(decks)
    .where(eq(decks.ownerId, ownerId));
}

export function readArchetypes(db: Db, ownerId: string): Promise<Archetype[]> {
  return db
    .select({
      id: archetypes.id,
      name: archetypes.name,
      keyCards: archetypes.keyCards,
      icons: archetypes.icons,
    })
    .from(archetypes)
    .where(eq(archetypes.ownerId, ownerId))
    .then((rows) => rows.map(({ icons, ...row }) => ({ ...row, icons: icons ?? [] })));
}

export function deckIcons(
  deck: { cards: SharedDeck['cards']; icons: string[] | null },
  meta: Archetype[],
): string[] {
  return deck.icons?.length ? deck.icons : guessDeckIcons(deck.cards, meta);
}
