// El perfil de una cuenta visto por otra persona. Aquí se decide qué se enseña: lo que no se comparte
// ni se consulta ni sale de la API.

import { guessDeckIcons } from '@pokehub/domain/pokemonIcons';
import {
  PROFILE_PARTS,
  type ProfilePart,
  type ProfileViewer,
  type PublicProfile,
  SHARED_GAMES,
  type SharedDeck,
  type SharedHistory,
  type SharedWant,
  type Visibility,
} from '@pokehub/domain/social';
import type { Archetype } from '@pokehub/domain/types';
import { and, asc, count, desc, eq } from 'drizzle-orm';
import type { Db } from '../db/client';
import { archetypes, decks, games, user, wants } from '../db/schema';
import { notFound } from '../http/errors';
import { readPrivacy, readRelation } from './people';

/** Quién mira: tú, un amigo o cualquiera. Cada uno ve lo suyo y lo de los siguientes. */
const CAN_SEE: Record<ProfileViewer, Visibility[]> = {
  me: ['private', 'friends', 'public'],
  friends: ['friends', 'public'],
  public: ['public'],
};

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
  const [owner] = await db
    .select({ id: user.id, username: user.displayUsername })
    .from(user)
    .where(and(eq(user.username, username.toLowerCase()), eq(user.emailVerified, true)));
  if (!owner) throw notFound();

  const isMe = owner.id === viewerId;
  const link = viewerId === null || isMe ? null : await readRelation(db, viewerId, owner.id);
  if (link?.blocked) throw notFound();
  const viewer = isMe ? (as ?? 'me') : link?.relation === 'friends' ? 'friends' : 'public';

  const privacy = await readPrivacy(db, owner.id);
  const sees = (part: ProfilePart) => CAN_SEE[viewer].includes(privacy[part]);
  const known = isMe || (link !== null && link.relation !== 'none');
  // Quien no quiere que lo encuentren y no enseña nada tampoco se descubre probando nombres.
  if (!privacy.searchable && !known && !PROFILE_PARTS.some(sees)) throw notFound();

  const [history, deck, wanted] = await Promise.all([
    sees('history') ? sharedHistory(db, owner.id) : null,
    sees('deck') ? sharedDeck(db, owner.id) : null,
    sees('wants') ? sharedWants(db, owner.id) : null,
  ]);
  return {
    username: owner.username,
    relation: isMe ? 'me' : (link?.relation ?? null),
    history,
    deck,
    wants: wanted,
  };
}

function readArchetypes(db: Db, ownerId: string): Promise<Archetype[]> {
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
      .select({
        playedAt: games.playedAt,
        result: games.result,
        deckId: games.deckId,
        deckName: games.deckName,
        archetypeId: games.archetypeId,
        wentFirst: games.wentFirst,
        turns: games.turns,
      })
      .from(games)
      .where(finished)
      .orderBy(desc(games.playedAt), desc(games.id))
      .limit(SHARED_GAMES),
    readArchetypes(db, ownerId),
    db
      .select({ id: decks.id, cards: decks.cards, icons: decks.icons })
      .from(decks)
      .where(eq(decks.ownerId, ownerId)),
  ]);
  const totalOf = (result: string) => totals.find((row) => row.result === result)?.total ?? 0;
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
  return {
    wins: totalOf('win'),
    losses: totalOf('loss'),
    ties: totalOf('tie'),
    games: rows.map(({ deckId, archetypeId, playedAt, ...row }) => {
      const archetype = archetypeId ? archetypeById.get(archetypeId) : undefined;
      return {
        ...row,
        playedAt: new Date(playedAt).toISOString(),
        deckIcons: deckId ? iconsOf(deckId) : [],
        opponentDeck: archetype ? { name: archetype.name, icons: archetype.icons ?? [] } : null,
      };
    }),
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

function deckIcons(
  deck: { cards: SharedDeck['cards']; icons: string[] | null },
  meta: Archetype[],
): string[] {
  return deck.icons?.length ? deck.icons : guessDeckIcons(deck.cards, meta);
}
