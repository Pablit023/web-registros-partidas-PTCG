// Base de datos local en IndexedDB (Dexie). Vive en el navegador; si se activa en Ajustes, una
// copia se guarda además en un archivo del ordenador (src/data/diskSync.ts).

import Dexie, { type EntityTable } from 'dexie';
import { META_SEED } from '@pokehub/domain/metaSeed';
import { newProfile, profileId, profilesFromGames } from '@pokehub/domain/profiles';
import type { Archetype, Deck, Game, Profile, Settings, Tournament } from '@pokehub/domain/types';
import { getMessages } from '../i18n';

/** La foto de una carta, descargada de TCGdex. No va en la copia de seguridad: se vuelve a bajar. */
export interface StoredCardImage {
  /** Expansión y número: "TEF|144". */
  key: string;
  blob: Blob;
}

export const DEFAULT_PLAYER_NAME = 'Pablolo23';

export class PtcgDatabase extends Dexie {
  decks!: EntityTable<Deck, 'id'>;
  games!: EntityTable<Game, 'id'>;
  archetypes!: EntityTable<Archetype, 'id'>;
  settings!: EntityTable<Settings, 'id'>;
  tournaments!: EntityTable<Tournament, 'id'>;
  cardImages!: EntityTable<StoredCardImage, 'key'>;
  profiles!: EntityTable<Profile, 'id'>;

  constructor(name = 'registro-partidas-ptcg') {
    super(name);
    this.version(1).stores({
      decks: 'id, name, isCurrent',
      games: 'id, playedAt, status, deckId, archetypeId',
      archetypes: 'id, name',
      settings: 'id',
    });
    // v2: los mazos del meta guardados antes reciben los iconos de la lista inicial.
    this.version(2).upgrade((tx) =>
      tx
        .table<Archetype>('archetypes')
        .toCollection()
        .modify((archetype) => {
          archetype.icons = withSeedIcons(archetype).icons;
        }),
    );
    // v3: torneos, y las partidas se pueden buscar por torneo.
    this.version(3).stores({
      games: 'id, playedAt, status, deckId, archetypeId, tournamentId',
      tournaments: 'id, startedAt',
    });
    // v4: fotos de las cartas de los mazos, para que salgan sin conexión (ver cardImages.ts).
    this.version(4).stores({
      cardImages: 'key',
    });
    // v5: perfiles, uno por persona. Se crean el tuyo y los de los rivales de las partidas que ya hay.
    this.version(5)
      .stores({ profiles: 'id, username' })
      .upgrade(async (tx) => {
        const games = await tx.table<Game>('games').toArray();
        const settings = await tx.table<Settings>('settings').get('settings');
        const playerName = settings?.playerName ?? DEFAULT_PLAYER_NAME;
        const now = new Date().toISOString();
        await tx.table<Profile>('profiles').bulkPut(profilesFromGames(games, playerName, now));
      });
    this.on('populate', (tx) => {
      void tx.table('archetypes').bulkAdd(META_SEED.map((a) => ({ ...a, id: newId() })));
      void tx.table('settings').add({ id: 'settings', playerName: DEFAULT_PLAYER_NAME });
      void tx.table('profiles').add(newProfile(DEFAULT_PLAYER_NAME, new Date().toISOString()));
    });
  }
}

/** Un mazo del meta sin iconos recibe los de la lista inicial, si está en ella. */
function withSeedIcons(archetype: Archetype): Archetype {
  if (archetype.icons?.length) return archetype;
  const seed = META_SEED.find((s) => s.name === archetype.name);
  return seed?.icons ? { ...archetype, icons: seed.icons } : archetype;
}

export const db = new PtcgDatabase();

export function newId(): string {
  return crypto.randomUUID();
}

export async function setCurrentDeck(deckId: string): Promise<void> {
  await db.transaction('rw', db.decks, async () => {
    await db.decks.toCollection().modify({ isCurrent: false });
    await db.decks.update(deckId, { isCurrent: true });
  });
}

export async function saveSettings(changes: Partial<Omit<Settings, 'id'>>): Promise<void> {
  const current = await db.settings.get('settings');
  await db.settings.put({
    id: 'settings',
    playerName: DEFAULT_PLAYER_NAME,
    ...current,
    ...changes,
  });
}

// Perfiles

/**
 * Crea el perfil de cada nombre que aún no lo tiene. Si ya existe pero se escribe distinto (otras
 * mayúsculas), se queda con la forma nueva, que es la del juego.
 */
export async function ensureProfiles(usernames: string[]): Promise<void> {
  const now = new Date().toISOString();
  await db.transaction('rw', db.profiles, async () => {
    for (const username of usernames) {
      const profile = newProfile(username, now);
      if (profile.id === '') continue;
      const known = await db.profiles.get(profile.id);
      if (!known) await db.profiles.add(profile);
      else if (known.username !== profile.username)
        await db.profiles.update(profile.id, { username: profile.username });
    }
  });
}

/** Marca o desmarca un perfil como amigo. Tu propio perfil no se puede marcar. */
export async function setFriend(id: string, isFriend: boolean): Promise<void> {
  await db.transaction('rw', db.settings, db.profiles, async () => {
    const playerName = (await db.settings.get('settings'))?.playerName ?? DEFAULT_PLAYER_NAME;
    if (isFriend && id === profileId(playerName)) return;
    await db.profiles.update(id, { isFriend });
  });
}

/**
 * Añade un amigo por su nombre de TCG Live, aunque aún no hayas jugado contra él (crea su perfil).
 * Devuelve la clave de su perfil, o null si el nombre está vacío o es el tuyo.
 */
export async function addFriend(username: string): Promise<string | null> {
  const id = profileId(username);
  if (id === '') return null;
  return db.transaction('rw', db.settings, db.profiles, async () => {
    const playerName = (await db.settings.get('settings'))?.playerName ?? DEFAULT_PLAYER_NAME;
    if (id === profileId(playerName)) return null;
    await ensureProfiles([username]);
    await db.profiles.update(id, { isFriend: true });
    return id;
  });
}

/** Guarda una partida (nueva o editada) y crea el perfil del rival si es nuevo. */
export async function saveGame(game: Game): Promise<void> {
  await db.transaction('rw', db.games, db.profiles, async () => {
    await db.games.put(game);
    if (game.opponentName.trim()) await ensureProfiles([game.opponentName]);
  });
}

/**
 * Cambia tu nombre de TCG Live y tu perfil con él (conserva la fecha, las notas…). Si con el nombre
 * viejo también hay partidas como rival, ese perfil se queda y se crea otro para el nombre nuevo.
 */
export async function savePlayerName(name: string): Promise<void> {
  await db.transaction('rw', db.settings, db.profiles, db.games, async () => {
    const oldName = (await db.settings.get('settings'))?.playerName ?? DEFAULT_PLAYER_NAME;
    await saveSettings({ playerName: name.trim() });
    const oldId = profileId(oldName);
    const renamed = newProfile(name, new Date().toISOString());
    const old = await db.profiles.get(oldId);
    const takenId = renamed.id !== oldId && (await db.profiles.get(renamed.id)) !== undefined;
    const oldIsOpponent = await db.games.filter((g) => profileId(g.opponentName) === oldId).count();
    if (old && !takenId && oldIsOpponent === 0) {
      await db.profiles.delete(oldId);
      await db.profiles.put({ ...old, id: renamed.id, username: renamed.username });
    } else {
      await ensureProfiles([name]);
    }
  });
}

/** Añade los perfiles que falten según las partidas y tu nombre (para copias sin perfiles). */
async function fillProfilesFromGames(): Promise<void> {
  const games = await db.games.toArray();
  const playerName = (await db.settings.get('settings'))?.playerName ?? DEFAULT_PLAYER_NAME;
  const known = new Set(await db.profiles.toCollection().primaryKeys());
  const missing = profilesFromGames(games, playerName, new Date().toISOString()).filter(
    (profile) => !known.has(profile.id),
  );
  await db.profiles.bulkAdd(missing);
}

// Copia de seguridad: un JSON con todo, para guardarlo o pasarlo a otro ordenador.

export interface Backup {
  app: 'registro-partidas-ptcg';
  version: 1;
  exportedAt: string;
  decks: Deck[];
  games: Game[];
  archetypes: Archetype[];
  settings: Settings[];
  /** Las copias anteriores a los torneos no lo traen. */
  tournaments?: Tournament[];
  /** Las copias anteriores a los perfiles no lo traen: se rehacen desde las partidas. */
  profiles?: Profile[];
}

export async function exportBackup(): Promise<Backup> {
  const [decks, games, archetypes, settings, tournaments, profiles] = await Promise.all([
    db.decks.toArray(),
    db.games.toArray(),
    db.archetypes.toArray(),
    db.settings.toArray(),
    db.tournaments.toArray(),
    db.profiles.toArray(),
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
  };
}

/** Sustituye todos los datos por los de la copia. Lanza un error si el archivo no es una copia. */
export async function importBackup(data: unknown): Promise<void> {
  const backup = data as Partial<Backup>;
  if (
    backup?.app !== 'registro-partidas-ptcg' ||
    !Array.isArray(backup.decks) ||
    !Array.isArray(backup.games) ||
    !Array.isArray(backup.archetypes)
  ) {
    throw new Error(getMessages().settings.notBackup);
  }
  const tables = [db.decks, db.games, db.archetypes, db.settings, db.tournaments, db.profiles];
  await db.transaction('rw', tables, async () => {
    await Promise.all([
      db.decks.clear(),
      db.games.clear(),
      db.archetypes.clear(),
      db.tournaments.clear(),
      db.profiles.clear(),
    ]);
    await db.tournaments.bulkAdd(backup.tournaments ?? []);
    await db.decks.bulkAdd(backup.decks ?? []);
    await db.games.bulkAdd(backup.games ?? []);
    // Las copias anteriores a los iconos los reciben aquí, como en la versión 2 de la base de datos.
    await db.archetypes.bulkAdd((backup.archetypes ?? []).map(withSeedIcons));
    if (Array.isArray(backup.settings) && backup.settings.length > 0) {
      await db.settings.clear();
      await db.settings.bulkAdd(backup.settings);
    }
    if (Array.isArray(backup.profiles)) await db.profiles.bulkPut(backup.profiles);
    await fillProfilesFromGames();
  });
}

// Torneos

/** Crea un torneo y activa el modo torneo con él. */
export async function startTournament(name: string, startedAt: string): Promise<string> {
  const id = newId();
  await db.tournaments.add({ id, name, startedAt, finishedAt: null, notes: '' });
  await saveSettings({ activeTournamentId: id });
  return id;
}

/** Termina un torneo y, si era el activo, sale del modo torneo. */
export async function finishTournament(id: string): Promise<void> {
  await db.tournaments.update(id, { finishedAt: new Date().toISOString() });
  const settings = await db.settings.get('settings');
  if (settings?.activeTournamentId === id) await saveSettings({ activeTournamentId: null });
}

/** Vuelve a abrir un torneo terminado y lo activa. */
export async function resumeTournament(id: string): Promise<void> {
  await db.tournaments.update(id, { finishedAt: null });
  await saveSettings({ activeTournamentId: id });
}

/** Borra un torneo; sus partidas se conservan como partidas normales. */
export async function deleteTournament(id: string): Promise<void> {
  await db.transaction('rw', db.tournaments, db.games, db.settings, async () => {
    await db.games.where('tournamentId').equals(id).modify({ tournamentId: null, round: null });
    await db.tournaments.delete(id);
    const settings = await db.settings.get('settings');
    if (settings?.activeTournamentId === id) await saveSettings({ activeTournamentId: null });
  });
}
