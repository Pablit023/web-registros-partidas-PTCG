// Leer y cambiar los datos de una cuenta. Todas las funciones piden el dueño, que siempre es quien ha
// entrado: nunca llega en los datos.

import { META_SEED } from '@pokehub/domain/metaSeed';
import { newProfile } from '@pokehub/domain/profiles';
import type { AccountSettings, AccountTables, Change, TableName } from '@pokehub/domain/sync';
import type { Game } from '@pokehub/domain/types';
import { and, asc, count, eq, getTableColumns, gt, type InferSelectModel, sql } from 'drizzle-orm';
import type { PgColumn, PgTable } from 'drizzle-orm/pg-core';
import { randomUUID } from 'node:crypto';
import type { SessionUser } from '../auth/session';
import type { Db } from '../db/client';
import * as schema from '../db/schema';
import { conflict, HttpError, invalidData } from '../http/errors';

/** Una conexión, o una transacción abierta en ella. */
export type Tx = Pick<Db, 'select' | 'selectDistinct' | 'insert' | 'update' | 'delete' | 'execute'>;

type OwnedTable = PgTable & { ownerId: PgColumn; id: PgColumn };

export const TABLES: Record<TableName, OwnedTable> = {
  decks: schema.decks,
  archetypes: schema.archetypes,
  tournaments: schema.tournaments,
  games: schema.games,
  profiles: schema.profiles,
  collection: schema.collection,
  wants: schema.wants,
};

/** Cuántas filas puede guardar una cuenta en cada tabla: de sobra para usarla, no para abusar. */
export const MAX_ROWS: Record<TableName, number> = {
  decks: 2_000,
  archetypes: 2_000,
  tournaments: 5_000,
  games: 50_000,
  profiles: 50_000,
  collection: 100_000,
  wants: 2_000,
};

/** Y cuánto puede ocupar en cada una: son miles de partidas con su log. */
const MAX_BYTES = 200 * 1024 * 1024;

const INSERT_BATCH = 500;

const isoDate = (value: string) => new Date(value).toISOString();

/** De la fila guardada a lo que espera la web: sin el dueño, con las fechas en ISO y sin nulos de más. */
const FROM_ROW = {
  decks: ({ ownerId: _, icons, ...row }: InferSelectModel<typeof schema.decks>) => ({
    ...row,
    createdAt: isoDate(row.createdAt),
    ...(icons && { icons }),
  }),
  archetypes: ({ ownerId: _, icons, ...row }: InferSelectModel<typeof schema.archetypes>) => ({
    ...row,
    ...(icons && { icons }),
  }),
  tournaments: ({ ownerId: _, ...row }: InferSelectModel<typeof schema.tournaments>) => ({
    ...row,
    startedAt: isoDate(row.startedAt),
    finishedAt: row.finishedAt && isoDate(row.finishedAt),
  }),
  games: ({ ownerId: _, ...row }: InferSelectModel<typeof schema.games>) => ({
    ...row,
    playedAt: isoDate(row.playedAt),
  }),
  profiles: ({ ownerId: _, notes, ...row }: InferSelectModel<typeof schema.profiles>) => ({
    ...row,
    createdAt: isoDate(row.createdAt),
    ...(notes !== null && { notes }),
  }),
  collection: ({ ownerId: _, ...row }: InferSelectModel<typeof schema.collection>) => ({
    ...row,
    addedAt: isoDate(row.addedAt),
  }),
  wants: ({ ownerId: _, ...row }: InferSelectModel<typeof schema.wants>) => ({
    ...row,
    addedAt: isoDate(row.addedAt),
  }),
} satisfies { [T in TableName]: (row: never) => AccountTables[T] };

function fromRow<T extends TableName>(table: T, row: unknown): AccountTables[T] {
  const convert = Object.hasOwn(FROM_ROW, table) ? FROM_ROW[table] : undefined;
  if (typeof convert !== 'function') throw invalidData();
  return convert(row as never) as unknown as AccountTables[T];
}

/** De lo que manda la web a columnas: lo que no viene se guarda como vacío, no se queda lo de antes. */
function toRow(table: TableName, value: object): Record<string, unknown> {
  const empty: Record<TableName, object> = {
    decks: { icons: null },
    archetypes: { icons: null },
    tournaments: { placement: null },
    games: { tournamentId: null, round: null },
    profiles: { isFriend: false, notes: null },
    collection: {},
    wants: {},
  };
  return { ...empty[table], ...value };
}

export function owned(table: OwnedTable, owner: string, id?: string) {
  return id === undefined
    ? eq(table.ownerId, owner)
    : and(eq(table.ownerId, owner), eq(table.id, id));
}

/**
 * Prepara la cuenta la primera vez que se usa: sus ajustes, los mazos del meta con los que empieza y su
 * propia ficha.
 */
export async function ensureAccount(db: Db, user: SessionUser): Promise<void> {
  const [known] = await db
    .select({ ownerId: schema.accountState.ownerId })
    .from(schema.accountState)
    .where(eq(schema.accountState.ownerId, user.id));
  if (known) return;
  await db.transaction(async (tx) => {
    const created = await tx
      .insert(schema.accountState)
      .values({ ownerId: user.id, settings: { playerName: user.username } })
      .onConflictDoNothing()
      .returning();
    if (created.length === 0) return;
    await tx
      .insert(schema.archetypes)
      .values(META_SEED.map((seed) => ({ ...seed, id: randomUUID(), ownerId: user.id })));
    await tx.insert(schema.profiles).values({
      ...newProfile(user.username, new Date().toISOString()),
      isFriend: false,
      ownerId: user.id,
    });
  });
}

export async function readState(db: Tx, owner: string) {
  const [state] = await db
    .select({ revision: schema.accountState.revision, settings: schema.accountState.settings })
    .from(schema.accountState)
    .where(eq(schema.accountState.ownerId, owner));
  if (!state) throw conflict();
  return state;
}

/** Una página de una tabla, por orden de id. `after` es el último id de la página anterior. */
export async function listRows<T extends TableName>(
  db: Tx,
  owner: string,
  table: T,
  limit: number,
  after?: string,
): Promise<{ items: AccountTables[T][]; next: string | null }> {
  const target: OwnedTable = TABLES[table];
  const rows = await db
    .select()
    .from(target)
    .where(and(owned(target, owner), after === undefined ? undefined : gt(target.id, after)))
    .orderBy(asc(target.id))
    .limit(limit + 1);
  const items = rows.slice(0, limit).map((row) => fromRow(table, row));
  return { items, next: rows.length > limit ? (items.at(-1)?.id ?? null) : null };
}

export async function readRow<T extends TableName>(
  db: Tx,
  owner: string,
  table: T,
  id: string,
): Promise<AccountTables[T] | null> {
  const target: OwnedTable = TABLES[table];
  const [row] = await db
    .select()
    .from(target)
    .where(owned(target, owner, id));
  return row ? fromRow(table, row) : null;
}

/**
 * Aplica unos cambios de una cuenta, todos o ninguno, y devuelve su número de revisión. Dos cambios de
 * la misma cuenta a la vez se hacen uno detrás de otro.
 */
export async function applyChanges(db: Db, owner: string, changes: Change[]): Promise<number> {
  return db.transaction((tx) => changeAccount(tx, owner, () => applyAll(tx, owner, changes)));
}

/** Reserva la cuenta, hace el trabajo y sube su revisión, todo en la transacción `tx`. */
export async function changeAccount(
  tx: Tx,
  owner: string,
  work: () => Promise<void>,
): Promise<number> {
  const [locked] = await tx
    .select({ ownerId: schema.accountState.ownerId })
    .from(schema.accountState)
    .where(eq(schema.accountState.ownerId, owner))
    .for('update');
  if (!locked) throw conflict();
  await work();
  const [state] = await tx
    .update(schema.accountState)
    .set({ revision: sql`${schema.accountState.revision} + 1` })
    .where(eq(schema.accountState.ownerId, owner))
    .returning({ revision: schema.accountState.revision });
  return state?.revision ?? 0;
}

async function applyAll(tx: Tx, owner: string, changes: Change[]): Promise<void> {
  const touched = new Set<TableName>();
  for (const change of changes) {
    if (change.op === 'settings') await mergeSettings(tx, owner, change.value);
    else if (change.op === 'delete') await deleteRow(tx, owner, change.table, change.id);
    else {
      if (change.table === 'games') await checkReferences(tx, owner, change.value);
      if (change.table === 'decks' && change.value.isCurrent) await clearCurrentDeck(tx, owner);
      await putRow(tx, owner, change.table, change.value);
      touched.add(change.table);
    }
  }
  await checkQuotas(tx, owner, touched);
}

export async function putRow(
  tx: Tx,
  owner: string,
  table: TableName,
  value: { id: string },
): Promise<void> {
  const target: OwnedTable = TABLES[table];
  const row = toRow(table, value);
  await tx
    .insert(target)
    .values({ ...row, ownerId: owner } as never)
    .onConflictDoUpdate({ target: [target.ownerId, target.id], set: row as never });
}

/** Guarda filas nuevas, por tandas para no mandar una consulta enorme. */
export async function insertRows(
  tx: Tx,
  owner: string,
  table: TableName,
  rows: { id: string }[],
): Promise<void> {
  for (let i = 0; i < rows.length; i += INSERT_BATCH) {
    const batch = rows.slice(i, i + INSERT_BATCH).map((row) => ({
      ...toRow(table, row),
      ownerId: owner,
    }));
    await tx.insert(TABLES[table]).values(batch as never);
  }
}

export async function checkQuotas(
  tx: Tx,
  owner: string,
  tables: Iterable<TableName>,
  maxBytes = MAX_BYTES,
): Promise<void> {
  for (const name of tables) {
    const table = TABLES[name];
    // Lo que ocupa cada texto o JSON ya guardado (comprimido), sin tener que leerlo.
    const sizes = Object.values(getTableColumns(table))
      .filter((column) => column.dataType === 'string' || column.dataType === 'json')
      .map((column) => sql`coalesce(pg_column_size(${column}), 0)`);
    const [used] = await tx
      .select({
        rows: count(),
        bytes: sql`coalesce(sum(${sql.join(sizes, sql` + `)}), 0)`.mapWith(Number),
      })
      .from(table)
      .where(owned(table, owner));
    if (used && (used.rows > MAX_ROWS[name] || used.bytes > maxBytes))
      throw new HttpError(413, 'too_large');
  }
}

async function mergeSettings(tx: Tx, owner: string, changes: Partial<AccountSettings>) {
  if (changes.activeTournamentId) {
    const found = await readRow(tx, owner, 'tournaments', changes.activeTournamentId);
    if (!found) throw invalidData();
  }
  const { settings } = await readState(tx, owner);
  await tx
    .update(schema.accountState)
    .set({ settings: { ...settings, ...changes } })
    .where(eq(schema.accountState.ownerId, owner));
}

async function clearCurrentDeck(tx: Tx, owner: string) {
  await tx
    .update(schema.decks)
    .set({ isCurrent: false })
    .where(and(owned(schema.decks, owner), eq(schema.decks.isCurrent, true)));
}

/**
 * Una partida solo puede apuntar a mazos y torneos de su dueño. Se deja la referencia que ya tenía: el
 * mazo de una partida antigua puede estar borrado.
 */
async function checkReferences(tx: Tx, owner: string, game: Game) {
  const before = await readRow(tx, owner, 'games', game.id);
  const references = [
    ['decks', game.deckId, before?.deckId],
    ['archetypes', game.archetypeId, before?.archetypeId],
    ['archetypes', game.detectedArchetypeId, before?.detectedArchetypeId],
    ['tournaments', game.tournamentId, before?.tournamentId],
  ] as const;
  for (const [table, id, previous] of references) {
    if (id && id !== previous && !(await readRow(tx, owner, table, id))) throw invalidData();
  }
}

async function deleteRow(tx: Tx, owner: string, table: TableName, id: string) {
  const { games } = schema;
  if (table === 'archetypes') {
    await tx
      .update(games)
      .set({ archetypeId: null })
      .where(and(owned(games, owner), eq(games.archetypeId, id)));
  }
  if (table === 'tournaments') {
    await tx
      .update(games)
      .set({ tournamentId: null, round: null })
      .where(and(owned(games, owner), eq(games.tournamentId, id)));
    const { settings } = await readState(tx, owner);
    if (settings.activeTournamentId === id)
      await mergeSettings(tx, owner, { activeTournamentId: null });
  }
  await tx.delete(TABLES[table]).where(owned(TABLES[table], owner, id));
}
