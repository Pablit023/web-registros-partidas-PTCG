// Las repeticiones que se comparten. El log de una partida lleva el nombre del rival, así que nunca sale
// tal cual: antes se cambian los nombres (ver shareableLog), y una partida en la que no se sabe quién es
// quién no se comparte.

import { hasReplay, shareableLog } from '@pokehub/domain/replay';
import { SHARED_GAMES, type SharedReplay, type SharedReplayLog } from '@pokehub/domain/social';
import { and, desc, eq, inArray, like, ne, or } from 'drizzle-orm';
import type { Db } from '../db/client';
import { accountState, friendships, games, privacy, user } from '../db/schema';
import { notFound } from '../http/errors';
import { readAccess } from './access';
import { describeGames, readArchetypes, readDeckIcons, SHARED_COLUMNS } from './sharedGames';

type Owner = { id: string; username: string };

/** Terminadas y con un log que tenga algún turno. */
const isReplay = and(eq(games.status, 'finished'), like(games.log, '%Turno de %'));

/** Las últimas repeticiones de unas cuentas. Quien llama ya ha comprobado que se pueden ver. */
export async function sharedReplays(db: Db, owners: Owner[]): Promise<SharedReplay[]> {
  if (owners.length === 0) return [];
  const byId = new Map(owners.map((owner) => [owner.id, owner.username]));
  const rows = await db
    .select({ id: games.id, ownerId: games.ownerId, log: games.log, ...SHARED_COLUMNS })
    .from(games)
    .where(and(inArray(games.ownerId, [...byId.keys()]), isReplay))
    .orderBy(desc(games.playedAt), desc(games.id))
    .limit(SHARED_GAMES);

  const ownerIds = [...new Set(rows.map((row) => row.ownerId))];
  const about = new Map(
    await Promise.all(
      ownerIds.map(async (id) => {
        const [meta, ownDecks, playerName] = await Promise.all([
          readArchetypes(db, id),
          readDeckIcons(db, id),
          readPlayerName(db, id),
        ]);
        return [id, { describe: describeGames(meta, ownDecks), playerName }] as const;
      }),
    ),
  );
  return rows.flatMap(({ id, ownerId, log, ...row }) => {
    const owner = about.get(ownerId);
    if (!owner || !hasReplay(log, owner.playerName)) return [];
    return [{ id, owner: byId.get(ownerId) ?? '', ...owner.describe(row) }];
  });
}

/** Las repeticiones de tus amigos, las últimas primero. */
export async function friendsReplays(db: Db, me: string): Promise<SharedReplay[]> {
  const friends = await db
    .select({ id: user.id, username: user.displayUsername })
    .from(friendships)
    .innerJoin(
      user,
      and(or(eq(user.id, friendships.userA), eq(user.id, friendships.userB)), ne(user.id, me)),
    )
    .innerJoin(privacy, eq(privacy.userId, user.id))
    .where(
      and(
        or(eq(friendships.userA, me), eq(friendships.userB, me)),
        eq(friendships.accepted, true),
        inArray(privacy.replays, ['friends', 'public']),
      ),
    );
  return sharedReplays(db, friends);
}

/** Una repetición de `username`, con su log sin nombres. */
export async function readReplay(
  db: Db,
  username: string,
  gameId: string,
  viewerId: string | null,
): Promise<SharedReplayLog> {
  const { owner, sees } = await readAccess(db, username, viewerId);
  if (!sees('replays')) throw notFound();
  const [row] = await db
    .select({ log: games.log, opponentName: games.opponentName, ...SHARED_COLUMNS })
    .from(games)
    .where(and(eq(games.ownerId, owner.id), eq(games.id, gameId), isReplay));
  if (!row) throw notFound();
  const [meta, ownDecks, playerName] = await Promise.all([
    readArchetypes(db, owner.id),
    readDeckIcons(db, owner.id),
    readPlayerName(db, owner.id),
  ]);
  const log = shareableLog(row.log, playerName, {
    owner: owner.username,
    alsoRival: row.opponentName,
  });
  if (log === null) throw notFound();
  return { id: gameId, owner: owner.username, ...describeGames(meta, ownDecks)(row), log };
}

/** Cómo se llama en TCG Live. */
async function readPlayerName(db: Db, ownerId: string): Promise<string> {
  const [row] = await db
    .select({ settings: accountState.settings })
    .from(accountState)
    .where(eq(accountState.ownerId, ownerId));
  return row?.settings.playerName ?? '';
}
