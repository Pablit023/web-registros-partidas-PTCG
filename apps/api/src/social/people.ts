// Amigos, solicitudes y bloqueos. Quien pide algo es siempre el dueño de la sesión, y a la otra persona
// se la nombra por su usuario. Si no existe, si no quiere que la encuentren o si te ha bloqueado, la
// respuesta es la misma: no está.

import {
  DEFAULT_PRIVACY,
  type People,
  type Person,
  type Privacy,
  type Relation,
  SEARCH_RESULTS,
} from '@pokehub/domain/social';
import { and, asc, count, eq, ne, notExists, or, sql } from 'drizzle-orm';
import type { Tx } from '../data/store';
import type { Db } from '../db/client';
import { blocks, friendships, privacy, user } from '../db/schema';
import { conflict, HttpError, notFound } from '../http/errors';

/** Cuántas solicitudes sin contestar puede tener alguien, y cuántas relaciones en total. */
const MAX_PENDING = 100;
const MAX_FRIENDS = 2_000;

const pairOf = (a: string, b: string) => (a < b ? { userA: a, userB: b } : { userA: b, userB: a });

const pairIs = (a: string, b: string) => {
  const { userA, userB } = pairOf(a, b);
  return and(eq(friendships.userA, userA), eq(friendships.userB, userB));
};

const isIn = (id: string) => or(eq(friendships.userA, id), eq(friendships.userB, id));

/** Que no haya bloqueo, en ningún sentido, entre `me` y la fila de `users` de la consulta. */
const noBlockWith = (db: Tx, me: string) =>
  notExists(
    db
      .select({ one: sql`1` })
      .from(blocks)
      .where(
        or(
          and(eq(blocks.blockerId, me), eq(blocks.blockedId, user.id)),
          and(eq(blocks.blockerId, user.id), eq(blocks.blockedId, me)),
        ),
      ),
  );

async function findId(db: Tx, username: string): Promise<string> {
  const [found] = await db
    .select({ id: user.id })
    .from(user)
    .where(eq(user.username, username.toLowerCase()));
  if (!found) throw notFound();
  return found.id;
}

/**
 * Trabaja con una pareja de cuentas sin que otra petición la cambie a la vez: un bloqueo no puede
 * cruzarse con una solicitud.
 */
function withPair<T>(db: Db, me: string, other: string, work: (tx: Tx) => Promise<T>): Promise<T> {
  const { userA, userB } = pairOf(me, other);
  return db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${userA + userB}, 0))`);
    return work(tx);
  });
}

export async function searchPeople(db: Db, me: string, query: string): Promise<Person[]> {
  const text = query.toLowerCase().replace(/[\\%_]/g, '\\$&');
  const rows = await db
    .select({
      username: user.displayUsername,
      requestedBy: friendships.requestedBy,
      accepted: friendships.accepted,
    })
    .from(user)
    .leftJoin(privacy, eq(privacy.userId, user.id))
    .leftJoin(
      friendships,
      or(
        and(eq(friendships.userA, user.id), eq(friendships.userB, me)),
        and(eq(friendships.userB, user.id), eq(friendships.userA, me)),
      ),
    )
    .where(
      and(
        ne(user.id, me),
        eq(user.emailVerified, true),
        sql`coalesce(${privacy.searchable}, true)`,
        sql`${user.username} like ${`%${text}%`}`,
        noBlockWith(db, me),
      ),
    )
    // Primero los que empiezan por lo que se ha escrito.
    .orderBy(sql`${user.username} not like ${`${text}%`}`, asc(user.username))
    .limit(SEARCH_RESULTS);
  return rows.map(({ username, requestedBy, accepted }) => ({
    username,
    relation: relationOf(me, requestedBy, accepted),
  }));
}

function relationOf(me: string, requestedBy: string | null, accepted: boolean | null): Relation {
  if (requestedBy === null) return 'none';
  if (accepted) return 'friends';
  return requestedBy === me ? 'sent' : 'received';
}

export async function listPeople(db: Db, me: string): Promise<People> {
  const [relations, blocked, settings] = await Promise.all([
    db
      .select({
        username: user.displayUsername,
        requestedBy: friendships.requestedBy,
        accepted: friendships.accepted,
      })
      .from(friendships)
      .innerJoin(
        user,
        and(or(eq(user.id, friendships.userA), eq(user.id, friendships.userB)), ne(user.id, me)),
      )
      .where(isIn(me))
      .orderBy(asc(user.username)),
    db
      .select({ username: user.displayUsername })
      .from(blocks)
      .innerJoin(user, eq(user.id, blocks.blockedId))
      .where(eq(blocks.blockerId, me))
      .orderBy(asc(user.username)),
    readPrivacy(db, me),
  ]);
  const named = (relation: Person['relation']) =>
    relations
      .filter((row) => relationOf(me, row.requestedBy, row.accepted) === relation)
      .map((row) => row.username);
  return {
    friends: named('friends'),
    received: named('received'),
    sent: named('sent'),
    blocked: blocked.map((row) => row.username),
    privacy: settings,
  };
}

/** Manda una solicitud. Si la otra persona ya te la había mandado, os hacéis amigos. */
export async function requestFriend(db: Db, me: string, username: string): Promise<void> {
  const other = await findId(db, username);
  if (other === me) throw conflict();
  await withPair(db, me, other, async (tx) => {
    const [existing] = await tx.select().from(friendships).where(pairIs(me, other));
    if (existing) {
      if (!existing.accepted && existing.requestedBy !== me) await accept(tx, me, other);
      return;
    }
    const [reachable] = await tx
      .select({ id: user.id })
      .from(user)
      .leftJoin(privacy, eq(privacy.userId, user.id))
      .where(
        and(
          eq(user.id, other),
          eq(user.emailVerified, true),
          sql`coalesce(${privacy.searchable}, true)`,
          noBlockWith(tx, me),
        ),
      );
    if (!reachable) throw notFound();
    const [pending] = await tx
      .select({ total: count() })
      .from(friendships)
      .where(and(eq(friendships.requestedBy, me), eq(friendships.accepted, false)));
    if ((pending?.total ?? 0) >= MAX_PENDING) throw new HttpError(429, 'too_many_requests');
    await tx.insert(friendships).values({ ...pairOf(me, other), requestedBy: me });
  });
}

/** Acepta una solicitud. Solo puede hacerlo quien la recibió. */
export async function acceptFriend(db: Db, me: string, username: string): Promise<void> {
  const other = await findId(db, username);
  await withPair(db, me, other, (tx) => accept(tx, me, other));
}

async function accept(tx: Tx, me: string, other: string): Promise<void> {
  const [friends] = await tx.select({ total: count() }).from(friendships).where(isIn(me));
  if ((friends?.total ?? 0) > MAX_FRIENDS) throw conflict();
  const accepted = await tx
    .update(friendships)
    .set({ accepted: true })
    .where(
      and(pairIs(me, other), eq(friendships.accepted, false), eq(friendships.requestedBy, other)),
    )
    .returning();
  if (accepted.length === 0) throw notFound();
}

/** Deja de ser amigos, rechaza una solicitud o cancela la que se mandó. */
export async function removeFriend(db: Db, me: string, username: string): Promise<void> {
  const other = await findId(db, username);
  await withPair(db, me, other, (tx) => tx.delete(friendships).where(pairIs(me, other)));
}

/** Bloquea a alguien: dejáis de ser amigos y ya no te encuentra. */
export async function blockPerson(db: Db, me: string, username: string): Promise<void> {
  const other = await findId(db, username);
  if (other === me) throw conflict();
  await withPair(db, me, other, async (tx) => {
    await tx.delete(friendships).where(pairIs(me, other));
    await tx.insert(blocks).values({ blockerId: me, blockedId: other }).onConflictDoNothing();
  });
}

export async function unblockPerson(db: Db, me: string, username: string): Promise<void> {
  const other = await findId(db, username);
  await db.delete(blocks).where(and(eq(blocks.blockerId, me), eq(blocks.blockedId, other)));
}

/** Lo que deja ver una cuenta. */
export async function readPrivacy(db: Tx, userId: string): Promise<Privacy> {
  const [row] = await db.select().from(privacy).where(eq(privacy.userId, userId));
  if (!row) return DEFAULT_PRIVACY;
  const { userId: _, ...saved } = row;
  return saved;
}

export async function savePrivacy(db: Db, me: string, changes: Partial<Privacy>): Promise<void> {
  await db
    .insert(privacy)
    .values({ ...DEFAULT_PRIVACY, ...changes, userId: me })
    .onConflictDoUpdate({ target: privacy.userId, set: { ...changes, userId: me } });
}

/** Qué es una persona para otra, y si hay algún bloqueo entre las dos. */
export async function readRelation(
  db: Tx,
  me: string,
  other: string,
): Promise<{ relation: Relation; blocked: boolean }> {
  const [[row], [block]] = await Promise.all([
    db.select().from(friendships).where(pairIs(me, other)),
    db
      .select({ one: sql`1` })
      .from(blocks)
      .where(
        or(
          and(eq(blocks.blockerId, me), eq(blocks.blockedId, other)),
          and(eq(blocks.blockerId, other), eq(blocks.blockedId, me)),
        ),
      )
      .limit(1),
  ]);
  return {
    relation: relationOf(me, row?.requestedBy ?? null, row?.accepted ?? null),
    blocked: block !== undefined,
  };
}
