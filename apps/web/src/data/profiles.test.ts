import 'fake-indexeddb/auto';
import Dexie from 'dexie';
import { beforeEach, describe, expect, it } from 'vitest';
import type { Game } from '@pokehub/domain/types';
import {
  addFriend,
  db,
  exportBackup,
  importBackup,
  PtcgDatabase,
  saveGame,
  savePlayerName,
  saveSettings,
  setFriend,
} from './db';

function game(overrides: Partial<Game>): Game {
  return {
    id: crypto.randomUUID(),
    playedAt: '2026-11-22T20:00:00.000Z',
    status: 'finished',
    deckId: 'd1',
    deckName: 'Dragapult',
    prizes: [],
    result: 'win',
    opponentName: 'Rival',
    archetypeId: null,
    detectedArchetypeId: null,
    wentFirst: true,
    turns: 10,
    winReason: '',
    notes: '',
    log: '',
    opponentCards: [],
    ...overrides,
  };
}

async function profileIds(): Promise<string[]> {
  return ((await db.profiles.toCollection().primaryKeys()) as string[]).sort();
}

describe('migración a la versión 5', () => {
  it('crea los perfiles de las partidas que ya había', async () => {
    const name = 'migracion-perfiles';
    const old = new Dexie(name);
    old.version(4).stores({
      decks: 'id, name, isCurrent',
      games: 'id, playedAt, status, deckId, archetypeId, tournamentId',
      archetypes: 'id, name',
      settings: 'id',
      tournaments: 'id, startedAt',
      cardImages: 'key',
    });
    await old.table('settings').add({ id: 'settings', playerName: 'Pablolo23' });
    await old
      .table('games')
      .bulkAdd([
        game({ opponentName: 'Misty' }),
        game({ opponentName: 'misty ' }),
        game({ opponentName: 'Brock' }),
      ]);
    old.close();

    const upgraded = new PtcgDatabase(name);
    const profiles = await upgraded.profiles.toArray();
    expect(profiles.map((p) => p.id).sort()).toEqual(['brock', 'misty', 'pablolo23']);
    upgraded.close();
  });
});

describe('perfiles', () => {
  beforeEach(async () => {
    await db.delete();
    await db.open();
  });

  it('una base de datos nueva ya trae tu perfil', async () => {
    expect(await profileIds()).toEqual(['pablolo23']);
  });

  it('al guardar una partida con un rival nuevo se crea su perfil, una sola vez', async () => {
    await saveGame(game({ opponentName: 'Misty' }));
    await saveGame(game({ opponentName: ' MISTY' }));
    await saveGame(game({ opponentName: '' }));
    expect(await profileIds()).toEqual(['misty', 'pablolo23']);
    expect((await db.profiles.get('misty'))?.username).toBe('MISTY');
  });

  it('al cambiar tu nombre, tu perfil cambia con él', async () => {
    await db.profiles.update('pablolo23', { notes: 'yo' });
    await savePlayerName('Pablo99');
    expect(await profileIds()).toEqual(['pablo99']);
    expect(await db.profiles.get('pablo99')).toMatchObject({ username: 'Pablo99', notes: 'yo' });
  });

  it('si tu nombre viejo también es un rival, su perfil se queda', async () => {
    await saveGame(game({ opponentName: 'Pablolo23' }));
    await savePlayerName('Pablo99');
    expect(await profileIds()).toEqual(['pablo99', 'pablolo23']);
  });
});

describe('amigos', () => {
  beforeEach(async () => {
    await db.delete();
    await db.open();
  });

  it('marca y desmarca un perfil como amigo', async () => {
    await saveGame(game({ opponentName: 'Misty' }));
    await setFriend('misty', true);
    expect((await db.profiles.get('misty'))?.isFriend).toBe(true);
    await setFriend('misty', false);
    expect((await db.profiles.get('misty'))?.isFriend).toBe(false);
  });

  it('no deja marcar tu propio perfil', async () => {
    await setFriend('pablolo23', true);
    expect((await db.profiles.get('pablolo23'))?.isFriend).toBeUndefined();
    expect(await addFriend(' PABLOLO23 ')).toBeNull();
    expect(await addFriend('   ')).toBeNull();
  });

  it('añade un amigo por su nombre aunque no hayas jugado contra él', async () => {
    expect(await addFriend('  Brock ')).toBe('brock');
    expect(await db.profiles.get('brock')).toMatchObject({ username: 'Brock', isFriend: true });
    await saveGame(game({ opponentName: 'brock' }));
    expect((await db.profiles.get('brock'))?.isFriend).toBe(true);
  });

  it('cambiar tu nombre no quita tus amigos', async () => {
    await addFriend('Misty');
    await savePlayerName('Pablo99');
    expect((await db.profiles.get('misty'))?.isFriend).toBe(true);
  });
});

describe('copia de seguridad', () => {
  beforeEach(async () => {
    await db.delete();
    await db.open();
  });

  it('guarda y restaura los perfiles', async () => {
    await saveGame(game({ opponentName: 'Misty' }));
    await db.profiles.update('misty', { isFriend: true });
    const backup = await exportBackup();
    expect(backup.profiles?.map((p) => p.id).sort()).toEqual(['misty', 'pablolo23']);

    await db.delete();
    await db.open();
    await importBackup(JSON.parse(JSON.stringify(backup)));
    expect(await db.profiles.get('misty')).toMatchObject({ isFriend: true });
  });

  it('una copia antigua sin perfiles los rehace desde las partidas', async () => {
    await saveSettings({ playerName: 'Pablolo23' });
    await importBackup({
      app: 'registro-partidas-ptcg',
      version: 1,
      exportedAt: '2026-11-01T00:00:00.000Z',
      decks: [],
      games: [game({ opponentName: 'Brock' })],
      archetypes: [],
      settings: [{ id: 'settings', playerName: 'Ash' }],
    });
    expect(await profileIds()).toEqual(['ash', 'brock']);
  });
});
