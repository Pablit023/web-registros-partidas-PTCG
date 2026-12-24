// Traer una copia de seguridad a la cuenta: la de la app de antes, que vivía en el navegador, o la que
// se descarga desde Ajustes.

import type { CollectionItem } from '@pokehub/domain/collection';
import { withSeedIcons } from '@pokehub/domain/metaSeed';
import { profileId, profilesFromGames } from '@pokehub/domain/profiles';
import type { AccountSettings, AccountTables, TableName } from '@pokehub/domain/sync';
import type { Archetype, Deck, Game, Profile, Tournament } from '@pokehub/domain/types';
import type { Want } from '@pokehub/domain/wants';
import { and, eq, inArray } from 'drizzle-orm';
import type { Db } from '../db/client';
import * as schema from '../db/schema';
import { changeAccount, checkQuotas, insertRows, readState, TABLES, type Tx } from './store';

export interface ImportedData {
  decks: Deck[];
  games: Game[];
  archetypes: Archetype[];
  tournaments: Tournament[];
  profiles: Profile[];
  collection: CollectionItem[];
  wants: Want[];
  settings: AccountSettings[];
}

/** `replace` deja solo lo de la copia; `merge` lo suma a lo que hay, y si algo coincide gana la copia. */
export type ImportMode = 'replace' | 'merge';

const byId = <T extends { id: string }>(items: T[]) => [
  ...new Map(items.map((item) => [item.id, item])).values(),
];

export function importData(
  db: Db,
  owner: string,
  data: ImportedData,
  mode: ImportMode,
): Promise<number> {
  return db.transaction((tx) => changeAccount(tx, owner, () => bringIn(tx, owner, data, mode)));
}

async function bringIn(tx: Tx, owner: string, data: ImportedData, mode: ImportMode) {
  if (mode === 'replace') {
    for (const table of Object.values(TABLES))
      await tx.delete(table).where(eq(table.ownerId, owner));
  }

  // Un mazo del meta que ya está con el mismo nombre se actualiza en vez de salir dos veces.
  const existing = await tx
    .select({ id: schema.archetypes.id, name: schema.archetypes.name })
    .from(schema.archetypes)
    .where(eq(schema.archetypes.ownerId, owner));
  const idByName = new Map(existing.map((a) => [a.name.toLowerCase(), a.id]));
  const newId = new Map(
    data.archetypes.map((a) => [a.id, idByName.get(a.name.toLowerCase()) ?? a.id]),
  );
  const archetypes = data.archetypes.map((a) => ({
    ...withSeedIcons(a),
    id: newId.get(a.id) ?? a.id,
  }));

  const decks = byId(data.decks);
  const current = decks.find((deck) => deck.isCurrent)?.id;
  if (current) {
    await tx.update(schema.decks).set({ isCurrent: false }).where(eq(schema.decks.ownerId, owner));
  }

  await replaceRows(tx, owner, 'archetypes', byId(archetypes));
  await replaceRows(tx, owner, 'tournaments', byId(data.tournaments));
  await replaceRows(
    tx,
    owner,
    'decks',
    decks.map((deck) => ({ ...deck, isCurrent: deck.id === current })),
  );

  const [archetypeIds, tournamentIds] = await Promise.all([
    ids(tx, owner, 'archetypes'),
    ids(tx, owner, 'tournaments'),
  ]);
  const archetypeOf = (id: string | null) => {
    const mapped = id && (newId.get(id) ?? id);
    return mapped && archetypeIds.has(mapped) ? mapped : null;
  };
  const games = byId(data.games).map((game) => {
    const inTournament = Boolean(game.tournamentId && tournamentIds.has(game.tournamentId));
    return {
      ...game,
      archetypeId: archetypeOf(game.archetypeId),
      detectedArchetypeId: archetypeOf(game.detectedArchetypeId),
      tournamentId: inTournament ? game.tournamentId : null,
      round: inTournament ? game.round : null,
    };
  });
  await replaceRows(tx, owner, 'games', games);
  await replaceRows(tx, owner, 'collection', byId(data.collection));
  await replaceRows(tx, owner, 'wants', byId(data.wants));

  const settings = await bringSettings(tx, owner, data.settings[0], tournamentIds);
  await replaceRows(tx, owner, 'profiles', byId(data.profiles));
  // Las copias anteriores a los perfiles no los traen: salen de las partidas.
  const known = await ids(tx, owner, 'profiles');
  const missing = profilesFromGames(games, settings.playerName, new Date().toISOString());
  await insertRows(
    tx,
    owner,
    'profiles',
    missing.filter((profile) => !known.has(profile.id)),
  );
  await checkQuotas(tx, owner, Object.keys(TABLES) as TableName[]);
}

async function bringSettings(
  tx: Tx,
  owner: string,
  imported: AccountSettings | undefined,
  tournamentIds: Set<string>,
): Promise<AccountSettings> {
  const { settings: before } = await readState(tx, owner);
  const settings = { ...before, ...imported };
  const active = settings.activeTournamentId;
  settings.activeTournamentId = active && tournamentIds.has(active) ? active : null;
  await tx
    .update(schema.accountState)
    .set({ settings })
    .where(eq(schema.accountState.ownerId, owner));
  // La ficha que se creó con el nombre de la cuenta sobra si en el juego te llamas de otra forma.
  const oldId = profileId(before.playerName);
  if (oldId !== profileId(settings.playerName)) {
    const played = await tx
      .selectDistinct({ name: schema.games.opponentName })
      .from(schema.games)
      .where(eq(schema.games.ownerId, owner));
    if (!played.some(({ name }) => profileId(name) === oldId)) {
      await tx
        .delete(schema.profiles)
        .where(and(eq(schema.profiles.ownerId, owner), eq(schema.profiles.id, oldId)));
    }
  }
  return settings;
}

async function ids(tx: Tx, owner: string, table: TableName): Promise<Set<string>> {
  const target = TABLES[table];
  const rows = await tx.select({ id: target.id }).from(target).where(eq(target.ownerId, owner));
  return new Set(rows.map((row) => row.id as string));
}

async function replaceRows<T extends TableName>(
  tx: Tx,
  owner: string,
  table: T,
  rows: AccountTables[T][],
) {
  const target = TABLES[table];
  const known = await ids(tx, owner, table);
  const repeated = rows.map((row) => row.id).filter((id) => known.has(id));
  for (let i = 0; i < repeated.length; i += 1000) {
    await tx
      .delete(target)
      .where(and(eq(target.ownerId, owner), inArray(target.id, repeated.slice(i, i + 1000))));
  }
  await insertRows(tx, owner, table, rows);
}
