// El perfil de una cuenta visto por otra persona. Aquí se decide qué se enseña: lo que no se comparte
// ni se consulta ni sale de la API.

import {
  type ProfileViewer,
  type PublicProfile,
  SHARED_GAMES,
  type SharedDeck,
  type SharedHistory,
  type SharedWant,
} from '@pokehub/domain/social';
import { and, asc, count, desc, eq } from 'drizzle-orm';
import type { Db } from '../db/client';
import { decks, games, wants } from '../db/schema';
import { readAccess } from './access';
import { sharedReplays } from './replays';
import {
  deckIcons,
  describeGames,
  readArchetypes,
  readDeckIcons,
  SHARED_COLUMNS,
} from './sharedGames';

/**
 * El perfil de `username` para `viewerId` (null si no ha entrado). `as` es para mirar tu propio perfil
 * como lo ven los demás; en el de otra persona no hace nada.
 */
export async function readProfile(
  db: Db,
  username: string,
  viewerId: string | null,
  as?: ProfileViewer,
): Promise<PublicProfile> {
  const { owner, relation, sees } = await readAccess(db, username, viewerId, as);
  const [history, replays, deck, wanted] = await Promise.all([
    sees('history') ? sharedHistory(db, owner.id) : null,
    sees('replays') ? sharedReplays(db, [owner]) : null,
    sees('deck') ? sharedDeck(db, owner.id) : null,
    sees('wants') ? sharedWants(db, owner.id) : null,
  ]);
  return {
    username: owner.username,
    relation,
    history,
    replays,
    deck,
    wants: wanted,
  };
}

async function sharedHistory(db: Db, ownerId: string): Promise<SharedHistory> {
  const finished = and(eq(games.ownerId, ownerId), eq(games.status, 'finished'));
  const [totals, rows, meta, ownDecks] = await Promise.all([
    db
      .select({ result: games.result, total: count() })
      .from(games)
      .where(finished)
      .groupBy(games.result),
    // Solo las columnas que se enseñan: el rival, el log y las notas ni se leen.
    db
      .select(SHARED_COLUMNS)
      .from(games)
      .where(finished)
      .orderBy(desc(games.playedAt), desc(games.id))
      .limit(SHARED_GAMES),
    readArchetypes(db, ownerId),
    readDeckIcons(db, ownerId),
  ]);
  const totalOf = (result: string) => totals.find((row) => row.result === result)?.total ?? 0;
  const describe = describeGames(meta, ownDecks);
  return {
    wins: totalOf('win'),
    losses: totalOf('loss'),
    ties: totalOf('tie'),
    games: rows.map(describe),
  };
}

async function sharedDeck(db: Db, ownerId: string): Promise<SharedDeck | null> {
  const [[deck], meta] = await Promise.all([
    db
      .select({ name: decks.name, cards: decks.cards, icons: decks.icons })
      .from(decks)
      .where(and(eq(decks.ownerId, ownerId), eq(decks.isCurrent, true)))
      .limit(1),
    readArchetypes(db, ownerId),
  ]);
  if (!deck) return null;
  return {
    name: deck.name,
    icons: deckIcons(deck, meta),
    cards: deck.cards.map(({ count: copies, name, set, number, category }) => ({
      count: copies,
      name,
      set,
      number,
      category,
    })),
  };
}

function sharedWants(db: Db, ownerId: string): Promise<SharedWant[]> {
  return db
    .select({ id: wants.id, quantity: wants.quantity, notes: wants.notes })
    .from(wants)
    .where(eq(wants.ownerId, ownerId))
    .orderBy(desc(wants.addedAt), asc(wants.id));
}
