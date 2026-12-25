// Los cambios en los datos de la cuenta. Primero se guardan en la API y, si va bien, en la copia local,
// así que lo que se ve en pantalla es siempre lo que está guardado. Si la API no responde, el cambio no
// se hace y la pantalla lo dice.

import {
  collectionId,
  type CollectionItem,
  type CollectionKey,
  MAX_QUANTITY,
} from '@pokehub/domain/collection';
import { newProfile, profileId } from '@pokehub/domain/profiles';
import {
  type AccountSettings,
  type AccountTables,
  type Backup,
  type Change,
  MAX_CHANGES,
  TABLE_NAMES,
  type TableName,
} from '@pokehub/domain/sync';
import type { Archetype, Deck, Game, Profile, Tournament } from '@pokehub/domain/types';
import type { Want } from '@pokehub/domain/wants';
import type { EntityTable } from 'dexie';
import { getMessages } from '../i18n';
import { api } from './api';
import { db, newId, openDatabase } from './db';

const PAGE_SIZE = 500;

const tables = () => TABLE_NAMES.map((name) => db[name]);

/** Los cambios van de uno en uno: el siguiente se calcula cuando ya está guardado el anterior. */
let queue: Promise<unknown> = Promise.resolve();

function inOrder<T>(work: () => Promise<T>): Promise<T> {
  const result = queue.then(work, work);
  queue = result.catch(() => undefined);
  // Una promesa nueva: si nadie trata su error, llega a ErrorNotice. La de arriba ya cuenta como tratada.
  return result.then((value) => value);
}

// Traer los datos

/** Prepara la copia local de una cuenta. La primera vez espera a tenerla entera. */
export async function openAccount(userId: string): Promise<void> {
  await openDatabase(userId);
  const known = await db.sync.get('sync');
  if (known) void refreshAccount().catch(() => undefined);
  else await refreshAccount();
}

/** Trae los datos de la API si han cambiado desde otro sitio. */
export function refreshAccount(): Promise<void> {
  return inOrder(pull);
}

async function pull(): Promise<void> {
  const target = db;
  const state = await api<{ revision: number; settings: AccountSettings }>('GET', '/me/state');
  if ((await target.sync.get('sync'))?.revision === state.revision) return;
  const all = await Promise.all(TABLE_NAMES.map(fetchTable));
  // Si mientras tanto se ha cambiado de cuenta, estos datos ya no van aquí.
  if (target !== db) return;
  await db.transaction('rw', [...tables(), db.settings, db.sync], async () => {
    await Promise.all(
      TABLE_NAMES.map(async (name, i) => {
        const table = db[name] as EntityTable<{ id: string }, 'id'>;
        await table.clear();
        await table.bulkPut(all[i] ?? []);
      }),
    );
    await db.settings.put({ id: 'settings', ...state.settings });
    await db.sync.put({ id: 'sync', revision: state.revision });
  });
}

async function fetchTable<T extends TableName>(name: T): Promise<AccountTables[T][]> {
  const items: AccountTables[T][] = [];
  let after: string | null = null;
  do {
    const query: string = after === null ? '' : `&after=${encodeURIComponent(after)}`;
    const page: { items: AccountTables[T][]; next: string | null } = await api(
      'GET',
      `/me/data/${name}?limit=${PAGE_SIZE}${query}`,
    );
    items.push(...page.items);
    after = page.next;
  } while (after !== null);
  return items;
}

// Guardar cambios

/** Calcula unos cambios con los datos de ahora y los guarda. Lanza ApiError si no se ha podido. */
export function change(work: () => Change[] | Promise<Change[]>): Promise<void> {
  return inOrder(async () => {
    const changes = await work();
    for (let i = 0; i < changes.length; i += MAX_CHANGES) {
      await commit(changes.slice(i, i + MAX_CHANGES));
    }
  });
}

async function commit(changes: Change[]): Promise<void> {
  const { revision } = await api<{ revision: number }>('POST', '/me/changes', { changes });
  const upToDate = await db.transaction('rw', [...tables(), db.settings, db.sync], async () => {
    const before = await db.sync.get('sync');
    for (const item of changes) await applyLocally(item);
    // Si se ha saltado algún número, ha habido cambios desde otro sitio y hay que traerlos.
    if (before?.revision !== revision - 1) return false;
    await db.sync.put({ id: 'sync', revision });
    return true;
  });
  // Lo que se quería guardar ya está guardado: si traer lo demás falla, se hará la próxima vez.
  if (!upToDate) await pull().catch(() => undefined);
}

/** Hace en la copia local lo mismo que la API (ver Change). */
async function applyLocally(item: Change): Promise<void> {
  if (item.op === 'settings') {
    await db.settings.update('settings', item.value);
    return;
  }
  const table = db[item.table] as EntityTable<{ id: string }, 'id'>;
  if (item.op === 'put') {
    if (item.table === 'decks' && item.value.isCurrent)
      await db.decks.toCollection().modify({ isCurrent: false });
    await table.put(item.value);
    return;
  }
  if (item.table === 'archetypes')
    await db.games.where('archetypeId').equals(item.id).modify({ archetypeId: null });
  if (item.table === 'tournaments') {
    await db.games
      .where('tournamentId')
      .equals(item.id)
      .modify({ tournamentId: null, round: null });
    if ((await db.settings.get('settings'))?.activeTournamentId === item.id)
      await db.settings.update('settings', { activeTournamentId: null });
  }
  await table.delete(item.id);
}

/** Cambia unos campos de algo guardado. Si ya no está, no hace nada. */
function update<T extends TableName>(
  name: T,
  id: string,
  changes: Partial<AccountTables[T]>,
): Promise<void> {
  return change(async () => {
    const value = await (db[name] as EntityTable<{ id: string }, 'id'>).get(id);
    if (!value) return [];
    return [{ op: 'put', table: name, value: { ...value, ...changes } } as unknown as Change];
  });
}

// Mazos

/** Guarda un mazo nuevo. El primero queda siempre como actual. */
export function addDeck(deck: Omit<Deck, 'id'>): Promise<void> {
  return change(async () => {
    const isFirst = (await db.decks.count()) === 0;
    const value = { ...deck, id: newId(), isCurrent: deck.isCurrent || isFirst };
    return [{ op: 'put', table: 'decks', value }];
  });
}

export function updateDeck(id: string, changes: Partial<Omit<Deck, 'id'>>): Promise<void> {
  return update('decks', id, changes);
}

export function setCurrentDeck(id: string): Promise<void> {
  return update('decks', id, { isCurrent: true });
}

/** Borra un mazo. Si era el actual, pasa a serlo otro. */
export function deleteDeck(deck: Deck): Promise<void> {
  return change(async () => {
    const changes: Change[] = [{ op: 'delete', table: 'decks', id: deck.id }];
    const next = deck.isCurrent && (await db.decks.filter((d) => d.id !== deck.id).first());
    if (next) changes.push({ op: 'put', table: 'decks', value: { ...next, isCurrent: true } });
    return changes;
  });
}

// Mazos del meta

export function addArchetypes(archetypes: Omit<Archetype, 'id'>[]): Promise<void> {
  return change(() =>
    archetypes.map((archetype) => ({
      op: 'put',
      table: 'archetypes',
      value: { ...archetype, id: newId() },
    })),
  );
}

export function updateArchetype(
  id: string,
  changes: Partial<Omit<Archetype, 'id'>>,
): Promise<void> {
  return update('archetypes', id, changes);
}

/** Borra un mazo del meta; sus partidas se quedan sin mazo rival. */
export function deleteArchetype(id: string): Promise<void> {
  return change(() => [{ op: 'delete', table: 'archetypes', id }]);
}

// Partidas

/** Guarda una partida (nueva o editada) y crea la ficha del rival si es nuevo. */
export function saveGame(game: Game): Promise<void> {
  return change(async () => [
    { op: 'put', table: 'games', value: game },
    ...(await missingProfiles([game.opponentName])),
  ]);
}

export function deleteGame(id: string): Promise<void> {
  return change(() => [{ op: 'delete', table: 'games', id }]);
}

// Torneos

/** Crea un torneo y activa el modo torneo con él. */
export async function startTournament(name: string, startedAt: string): Promise<string> {
  const id = newId();
  await change(() => [
    {
      op: 'put',
      table: 'tournaments',
      value: { id, name, startedAt, finishedAt: null, notes: '' },
    },
    { op: 'settings', value: { activeTournamentId: id } },
  ]);
  return id;
}

export function updateTournament(
  id: string,
  changes: Partial<Omit<Tournament, 'id'>>,
): Promise<void> {
  return update('tournaments', id, changes);
}

/** Termina un torneo y, si era el activo, sale del modo torneo. */
export function finishTournament(id: string): Promise<void> {
  return change(async () => {
    const tournament = await db.tournaments.get(id);
    if (!tournament) return [];
    const changes: Change[] = [
      {
        op: 'put',
        table: 'tournaments',
        value: { ...tournament, finishedAt: new Date().toISOString() },
      },
    ];
    if ((await db.settings.get('settings'))?.activeTournamentId === id)
      changes.push({ op: 'settings', value: { activeTournamentId: null } });
    return changes;
  });
}

/** Vuelve a abrir un torneo terminado y lo activa. */
export function resumeTournament(id: string): Promise<void> {
  return change(async () => {
    const tournament = await db.tournaments.get(id);
    if (!tournament) return [];
    return [
      { op: 'put', table: 'tournaments', value: { ...tournament, finishedAt: null } },
      { op: 'settings', value: { activeTournamentId: id } },
    ];
  });
}

/** Borra un torneo; sus partidas se conservan como partidas normales. */
export function deleteTournament(id: string): Promise<void> {
  return change(() => [{ op: 'delete', table: 'tournaments', id }]);
}

// Ajustes

export function saveSettings(changes: Partial<AccountSettings>): Promise<void> {
  return change(() => [{ op: 'settings', value: changes }]);
}

export async function readPlayerName(): Promise<string> {
  return (await db.settings.get('settings'))?.playerName ?? '';
}

/**
 * Cambia tu nombre de TCG Live y tu ficha con él (conserva la fecha, las notas…). Si con el nombre
 * viejo también hay partidas como rival, esa ficha se queda y se crea otra para el nombre nuevo.
 */
export function savePlayerName(name: string): Promise<void> {
  return change(async () => {
    const changes: Change[] = [{ op: 'settings', value: { playerName: name.trim() } }];
    const oldId = profileId(await readPlayerName());
    const renamed = newProfile(name, new Date().toISOString());
    const old = await db.profiles.get(oldId);
    const takenId = renamed.id !== oldId && (await db.profiles.get(renamed.id)) !== undefined;
    const oldIsOpponent = await db.games.filter((g) => profileId(g.opponentName) === oldId).count();
    if (old && !takenId && oldIsOpponent === 0) {
      const value = { ...old, id: renamed.id, username: renamed.username };
      changes.push(
        { op: 'delete', table: 'profiles', id: oldId },
        { op: 'put', table: 'profiles', value },
      );
    } else {
      changes.push(...(await missingProfiles([name])));
    }
    return changes;
  });
}

// Rivales

/**
 * Los cambios para que cada nombre tenga su ficha. Si ya existe pero se escribe distinto (otras
 * mayúsculas), se queda con la forma nueva, que es la del juego.
 */
async function missingProfiles(usernames: string[]): Promise<Change[]> {
  const now = new Date().toISOString();
  const changes: Change[] = [];
  for (const username of usernames) {
    const profile = newProfile(username, now);
    if (profile.id === '') continue;
    const known = await db.profiles.get(profile.id);
    if (known?.username === profile.username) continue;
    const value = known ? { ...known, username: profile.username } : profile;
    changes.push({ op: 'put', table: 'profiles', value });
  }
  return changes;
}

export function updateProfile(id: string, changes: Partial<Omit<Profile, 'id'>>): Promise<void> {
  return update('profiles', id, changes);
}

/** Marca o desmarca a alguien como amigo. A ti no te puedes marcar. */
export async function setFriend(id: string, isFriend: boolean): Promise<void> {
  if (isFriend && id === profileId(await readPlayerName())) return;
  await updateProfile(id, { isFriend });
}

/**
 * Añade un amigo por su nombre de TCG Live, aunque aún no hayas jugado contra él (crea su ficha).
 * Devuelve la clave de su ficha, o null si el nombre está vacío o es el tuyo.
 */
export async function addFriend(username: string): Promise<string | null> {
  const id = profileId(username);
  if (id === '' || id === profileId(await readPlayerName())) return null;
  await change(async () => {
    const known = (await db.profiles.get(id)) ?? newProfile(username, new Date().toISOString());
    const value = { ...known, username: newProfile(username, '').username, isFriend: true };
    return [{ op: 'put', table: 'profiles', value }];
  });
  return id;
}

// Colección

/**
 * Suma copias de una carta (o las quita, con un número negativo). Sin copias, el montón desaparece.
 */
export function addToCollection(key: CollectionKey, copies: number): Promise<void> {
  return change(async () => {
    const id = collectionId(key);
    const known = await db.collection.get(id);
    const quantity = Math.min((known?.quantity ?? 0) + copies, MAX_QUANTITY);
    if (quantity <= 0) return known ? [{ op: 'delete', table: 'collection', id }] : [];
    const { cardId, variant, language, condition } = key;
    const addedAt = known?.addedAt ?? new Date().toISOString();
    const value = { id, cardId, variant, language, condition, quantity, addedAt };
    return [{ op: 'put', table: 'collection', value }];
  });
}

export interface Copies {
  key: CollectionKey;
  copies: number;
  /** Cuándo se consiguieron, si se sabe. Un montón que ya estaba conserva su fecha. */
  addedAt?: string | null;
}

/** Junta las copias iguales en un solo montón. */
function mergeCopies(added: Copies[]): Map<string, Copies> {
  const merged = new Map<string, Copies>();
  for (const one of added) {
    const id = collectionId(one.key);
    const known = merged.get(id);
    merged.set(id, known ? { ...known, copies: known.copies + one.copies } : one);
  }
  return merged;
}

const pileOf = ({ key, copies, addedAt }: Copies, now: string): CollectionItem => {
  const { cardId, variant, language, condition } = key;
  return {
    id: collectionId(key),
    cardId,
    variant,
    language,
    condition,
    quantity: Math.min(copies, MAX_QUANTITY),
    addedAt: addedAt ?? now,
  };
};

/** Suma copias de muchas cartas a la vez (o las quita, con números negativos). */
export function addManyToCollection(added: Copies[]): Promise<void> {
  return change(async () => {
    const merged = mergeCopies(added);
    const known = await db.collection.bulkGet([...merged.keys()]);
    const now = new Date().toISOString();
    return [...merged].flatMap(([id, one], index): Change[] => {
      const before = known[index];
      const copies = (before?.quantity ?? 0) + one.copies;
      if (copies <= 0) return before ? [{ op: 'delete', table: 'collection', id }] : [];
      const addedAt = before?.addedAt ?? one.addedAt;
      return [{ op: 'put', table: 'collection', value: pileOf({ ...one, copies, addedAt }, now) }];
    });
  });
}

/** Deja en la colección solo estas copias. */
export function replaceCollection(copies: Copies[]): Promise<void> {
  return change(async () => {
    const merged = mergeCopies(copies);
    const now = new Date().toISOString();
    const known = new Map((await db.collection.toArray()).map((item) => [item.id, item]));
    // Lo que sobra se borra al final: si algo falla a medias, no se ha perdido nada.
    return [
      ...[...merged].flatMap(([id, one]): Change[] => {
        const before = known.get(id);
        const value = pileOf({ ...one, addedAt: one.addedAt ?? before?.addedAt }, now);
        const same = before?.quantity === value.quantity && before.addedAt === value.addedAt;
        return same ? [] : [{ op: 'put', table: 'collection', value }];
      }),
      ...[...known.keys()]
        .filter((id) => !merged.has(id))
        .map((id): Change => ({ op: 'delete', table: 'collection', id })),
    ];
  });
}

// Wants

/** Pone una carta en los wants, o cambia lo que se diga de ella. Con 0 copias se quita. */
export function setWant(
  id: string,
  changes: Partial<Pick<Want, 'quantity' | 'notes'>>,
): Promise<void> {
  return change(async () => {
    const known = await db.wants.get(id);
    const addedAt = known?.addedAt ?? new Date().toISOString();
    const value: Want = { id, quantity: 1, notes: '', addedAt, ...known, ...changes };
    if (value.quantity <= 0) return known ? [{ op: 'delete', table: 'wants', id }] : [];
    return [
      {
        op: 'put',
        table: 'wants',
        value: { ...value, quantity: Math.min(value.quantity, MAX_QUANTITY) },
      },
    ];
  });
}

/** Pone varias cartas en los wants. De las que ya estaban solo se sube la cantidad, si hace falta. */
export function wantCards(cards: { id: string; quantity: number }[]): Promise<void> {
  return change(async () => {
    const known = await db.wants.bulkGet(cards.map((card) => card.id));
    const addedAt = new Date().toISOString();
    return cards.flatMap(({ id, quantity }, index): Change[] => {
      const before = known[index];
      if (before && before.quantity >= quantity) return [];
      return [
        { op: 'put', table: 'wants', value: { notes: '', addedAt, ...before, id, quantity } },
      ];
    });
  });
}

/** Descuenta de los wants las copias conseguidas. Las que ya no hacen falta se quitan. */
export function fulfilWants(got: ReadonlyMap<string, number>): Promise<void> {
  return change(async () => {
    const wants = await db.wants.bulkGet([...got.keys()]);
    return wants.flatMap((want): Change[] => {
      if (!want) return [];
      const quantity = want.quantity - (got.get(want.id) ?? 0);
      if (quantity <= 0) return [{ op: 'delete', table: 'wants', id: want.id }];
      return [{ op: 'put', table: 'wants', value: { ...want, quantity } }];
    });
  });
}

// Copia de seguridad: un JSON con todo, para guardarlo o traerlo a otra cuenta.

export async function exportBackup(): Promise<Backup> {
  const [decks, games, archetypes, settings, tournaments, profiles, collection, wants] =
    await Promise.all([
      db.decks.toArray(),
      db.games.toArray(),
      db.archetypes.toArray(),
      db.settings.toArray(),
      db.tournaments.toArray(),
      db.profiles.toArray(),
      db.collection.toArray(),
      db.wants.toArray(),
    ]);
  return {
    app: 'registro-partidas-ptcg',
    version: 1,
    exportedAt: new Date().toISOString(),
    decks,
    games,
    archetypes,
    settings,
    tournaments,
    profiles,
    collection,
    wants,
  };
}

/**
 * Trae una copia a la cuenta: `replace` deja solo lo de la copia y `merge` lo suma a lo que hay. Lanza
 * un error si el archivo no es una copia.
 */
export function importBackup(data: unknown, mode: 'replace' | 'merge'): Promise<void> {
  return inOrder(async () => {
    if ((data as Partial<Backup> | null)?.app !== 'registro-partidas-ptcg') {
      throw new Error(getMessages().settings.notBackup);
    }
    await api('POST', '/me/import', { mode, backup: data });
    await pull();
  });
}
