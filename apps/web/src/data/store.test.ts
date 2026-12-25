import 'fake-indexeddb/auto';
import { type CollectionKey, MAX_QUANTITY } from '@pokehub/domain/collection';
import type { AccountSettings, Change } from '@pokehub/domain/sync';
import type { Archetype, Deck, Game, Profile } from '@pokehub/domain/types';
import Dexie from 'dexie';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from './api';
import { db, deleteDatabases } from './db';
import { readLegacyData } from './legacy';
import {
  addDeck,
  addFriend,
  addManyToCollection,
  addToCollection,
  deleteArchetype,
  deleteDeck,
  deleteTournament,
  exportBackup,
  fulfilWants,
  openAccount,
  refreshAccount,
  replaceCollection,
  saveGame,
  savePlayerName,
  setCurrentDeck,
  setFriend,
  setWant,
  startTournament,
  updateDeck,
  wantCards,
} from './store';

/** Una API de mentira: guarda el número de revisión, los cambios que llegan y lo que se descarga. */
const server = {
  revision: 0,
  settings: { playerName: 'Pablolo23' } as AccountSettings,
  rows: {} as Record<string, { id: string }[]>,
  changes: [] as Change[],
  down: false,
};

vi.mock('./api', async (original) => ({
  ...(await original<typeof import('./api')>()),
  api: async (method: string, path: string, body?: { changes: Change[] }) => {
    if (server.down) throw new ApiError('offline');
    if (path === '/me/state') return { revision: server.revision, settings: server.settings };
    if (method === 'POST') {
      server.changes.push(...(body?.changes ?? []));
      server.revision += 1;
      return { revision: server.revision };
    }
    // Las páginas, de una en una fila, para probar que se piden todas.
    const url = new URL(path, 'http://api');
    const rows = server.rows[url.pathname.split('/').pop() ?? ''] ?? [];
    const start = rows.findIndex((row) => row.id === url.searchParams.get('after')) + 1;
    const next = start + 1 < rows.length ? rows[start]?.id : null;
    return { items: rows.slice(start, start + 1), next };
  },
}));

const DATE = '2026-11-22T20:00:00.000Z';

function game(overrides: Partial<Game> = {}): Game {
  return {
    id: crypto.randomUUID(),
    playedAt: DATE,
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

const deck = (name: string): Omit<Deck, 'id'> => ({
  name,
  cards: [],
  isCurrent: false,
  createdAt: DATE,
  rawText: '',
});

const me: Profile = { id: 'pablolo23', username: 'Pablolo23', createdAt: DATE };
const profileIds = async () => (await db.profiles.toCollection().primaryKeys()).sort();

beforeEach(async () => {
  await deleteDatabases();
  Object.assign(server, {
    revision: 0,
    settings: { playerName: 'Pablolo23' },
    rows: { profiles: [me] },
    changes: [],
    down: false,
  });
  await openAccount('ana');
});

describe('la copia local de la cuenta', () => {
  it('trae todas las páginas de cada tabla', async () => {
    server.rows.games = [game({ id: '1' }), game({ id: '2' }), game({ id: '3' })];
    server.revision = 4;
    await refreshAccount();
    expect(await db.games.count()).toBe(3);
    expect(await db.sync.get('sync')).toMatchObject({ revision: 4 });
  });

  it('si no se puede guardar, no cambia nada y se sabe', async () => {
    server.down = true;
    await expect(saveGame(game())).rejects.toMatchObject({ code: 'offline' });
    expect(await db.games.count()).toBe(0);
  });

  it('si ha habido cambios desde otro sitio, los trae al guardar', async () => {
    const mine = game({ id: 'a' });
    const other = game({ id: 'b' });
    server.revision = 5;
    server.rows.games = [mine, other];
    await saveGame(mine);
    expect(await db.games.toCollection().primaryKeys()).toEqual(['a', 'b']);
  });

  it('al entrar con otra cuenta se borra la copia de la anterior', async () => {
    await saveGame(game());
    server.revision = 0;
    await openAccount('bea');
    expect(await db.games.count()).toBe(0);
    const names = await Dexie.getDatabaseNames();
    expect(names.filter((name) => name.startsWith('pokehub-'))).toEqual(['pokehub-bea']);
  });

  it('una cuenta ya abierta se ve sin conexión', async () => {
    await saveGame(game());
    server.down = true;
    await openAccount('ana');
    expect(await db.games.count()).toBe(1);
  });
});

describe('mazos, meta y torneos', () => {
  it('el primer mazo queda como actual, y solo hay uno actual', async () => {
    await addDeck(deck('Uno'));
    await addDeck(deck('Dos'));
    const [one, two] = await Promise.all(
      ['Uno', 'Dos'].map((name) => db.decks.where('name').equals(name).first()),
    );
    expect([one?.isCurrent, two?.isCurrent]).toEqual([true, false]);
    await setCurrentDeck(two!.id);
    await updateDeck(one!.id, { name: 'Uno nuevo' });
    expect((await db.decks.filter((d) => d.isCurrent).toArray()).map((d) => d.name)).toEqual([
      'Dos',
    ]);
    await deleteDeck((await db.decks.get(two!.id))!);
    expect(await db.decks.toArray()).toMatchObject([{ name: 'Uno nuevo', isCurrent: true }]);
  });

  it('borrar un torneo o un mazo del meta suelta sus partidas, como en la API', async () => {
    const id = await startTournament('Liga', DATE);
    expect((await db.settings.get('settings'))?.activeTournamentId).toBe(id);
    await saveGame(game({ id: 'g', tournamentId: id, round: 1, archetypeId: 'meta' }));
    await deleteTournament(id);
    await deleteArchetype('meta');
    expect(await db.games.get('g')).toMatchObject({
      tournamentId: null,
      round: null,
      archetypeId: null,
    });
    expect((await db.settings.get('settings'))?.activeTournamentId).toBeNull();
  });
});

describe('fichas de rivales', () => {
  it('al guardar una partida con un rival nuevo se crea su ficha, una sola vez', async () => {
    await saveGame(game({ opponentName: 'Misty' }));
    await saveGame(game({ opponentName: ' MISTY' }));
    await saveGame(game({ opponentName: '' }));
    expect(await profileIds()).toEqual(['misty', 'pablolo23']);
    expect((await db.profiles.get('misty'))?.username).toBe('MISTY');
  });

  it('al cambiar tu nombre, tu ficha cambia con él', async () => {
    await db.profiles.update('pablolo23', { notes: 'yo' });
    await savePlayerName('Pablo99');
    expect(await profileIds()).toEqual(['pablo99']);
    expect(await db.profiles.get('pablo99')).toMatchObject({ username: 'Pablo99', notes: 'yo' });
    expect((await db.settings.get('settings'))?.playerName).toBe('Pablo99');
  });

  it('si tu nombre viejo también es un rival, su ficha se queda', async () => {
    await saveGame(game({ opponentName: 'Pablolo23' }));
    await savePlayerName('Pablo99');
    expect(await profileIds()).toEqual(['pablo99', 'pablolo23']);
  });

  it('marca y desmarca a alguien como amigo', async () => {
    await saveGame(game({ opponentName: 'Misty' }));
    await setFriend('misty', true);
    expect((await db.profiles.get('misty'))?.isFriend).toBe(true);
    await setFriend('misty', false);
    expect((await db.profiles.get('misty'))?.isFriend).toBe(false);
  });

  it('no deja marcarte a ti', async () => {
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
});

describe('colección', () => {
  const card: CollectionKey = {
    cardId: 'sv06-130',
    variant: 'holo',
    language: 'es',
    condition: 'NM',
  };
  const id = 'sv06-130|holo|es|NM';

  it('suma las copias iguales y separa las que no lo son', async () => {
    await addToCollection(card, 2);
    await addToCollection(card, 1);
    await addToCollection({ ...card, condition: 'EX' }, 1);
    expect(await db.collection.count()).toBe(2);
    expect(await db.collection.get(id)).toMatchObject({ cardId: 'sv06-130', quantity: 3 });
  });

  it('dos pulsaciones seguidas cuentan las dos', async () => {
    await Promise.all([addToCollection(card, 1), addToCollection(card, 1)]);
    expect((await db.collection.get(id))?.quantity).toBe(2);
  });

  it('al quitar la última copia el montón desaparece', async () => {
    await addToCollection(card, 1);
    await addToCollection(card, -1);
    expect(await db.collection.count()).toBe(0);
    expect(server.changes.at(-1)).toEqual({ op: 'delete', table: 'collection', id });
    await addToCollection(card, -1);
    expect(await db.collection.count()).toBe(0);
  });

  it('añade muchas a la vez, y deshacerlo deja lo que había', async () => {
    await addToCollection(card, 1);
    const before = await db.collection.toArray();
    const added = [
      { key: card, copies: 2 },
      { key: card, copies: 1 },
      { key: { ...card, cardId: 'sv06-128' }, copies: 4 },
    ];
    await addManyToCollection(added);
    const all = await db.collection.toArray();
    expect(all.map(({ cardId, quantity }) => [cardId, quantity])).toEqual([
      ['sv06-128', 4],
      [card.cardId, 4],
    ]);
    await addManyToCollection(added.map(({ key, copies }) => ({ key, copies: -copies })));
    expect(await db.collection.toArray()).toEqual(before);
  });

  it('sustituye toda la colección y se puede volver a la de antes', async () => {
    await addToCollection(card, 3);
    await addToCollection({ ...card, cardId: 'sv06-128' }, 1);
    const before = await db.collection.toArray();
    server.changes = [];
    const addedAt = '2025-01-02T03:04:05.000Z';
    await replaceCollection([
      { key: { ...card, cardId: 'sv01-001' }, copies: 2, addedAt },
      { key: card, copies: 1 },
      { key: card, copies: 2 },
    ]);
    // La que no cambia no se vuelve a guardar, y lo que sobra se borra al final.
    expect(server.changes.map(({ op }) => op)).toEqual(['put', 'delete']);
    expect(await db.collection.toArray()).toEqual([
      expect.objectContaining({ cardId: 'sv01-001', quantity: 2, addedAt }),
      before.find((item) => item.cardId === card.cardId),
    ]);
    await replaceCollection(
      before.map((item) => ({ key: item, copies: item.quantity, addedAt: item.addedAt })),
    );
    expect(await db.collection.toArray()).toEqual(before);
  });

  it('no pasa del máximo y va en la copia de seguridad', async () => {
    await addToCollection(card, MAX_QUANTITY);
    await addToCollection(card, 5);
    expect((await exportBackup()).collection).toEqual([
      expect.objectContaining({ id, quantity: MAX_QUANTITY }),
    ]);
  });
});

describe('wants', () => {
  it('añade, cambia y quita una carta', async () => {
    await setWant('sv06-130', {});
    await setWant('sv06-130', { notes: 'En español' });
    await setWant('sv06-130', { quantity: 3 });
    expect(await db.wants.toArray()).toEqual([
      expect.objectContaining({ id: 'sv06-130', quantity: 3, notes: 'En español' }),
    ]);
    expect((await exportBackup()).wants).toHaveLength(1);
    await setWant('sv06-130', { quantity: 0 });
    expect(await db.wants.count()).toBe(0);
  });

  it('las que faltan en un mazo no bajan lo que ya pedías ni borran la nota', async () => {
    await setWant('a', { quantity: 4, notes: 'nota' });
    await setWant('b', { quantity: 1, notes: 'nota' });
    await wantCards([
      { id: 'a', quantity: 2 },
      { id: 'b', quantity: 2 },
      { id: 'c', quantity: 1 },
    ]);
    const wants = await db.wants.toArray();
    expect(wants.map(({ id, quantity, notes }) => [id, quantity, notes])).toEqual([
      ['a', 4, 'nota'],
      ['b', 2, 'nota'],
      ['c', 1, ''],
    ]);
  });
});

describe('conseguir cartas que se buscaban', () => {
  it('descuenta las copias y quita las que ya no hacen falta', async () => {
    await setWant('a', { quantity: 4, notes: 'nota' });
    await setWant('b', { quantity: 1 });
    await setWant('c', { quantity: 2 });
    await fulfilWants(
      new Map([
        ['a', 3],
        ['b', 2],
        ['otra', 1],
      ]),
    );
    const wants = await db.wants.toArray();
    expect(wants.map(({ id, quantity, notes }) => [id, quantity, notes])).toEqual([
      ['a', 1, 'nota'],
      ['c', 2, ''],
    ]);
  });
});

describe('los datos de antes de las cuentas', () => {
  it('lee una base antigua sin torneos ni perfiles, y no la cambia', async () => {
    const old = new Dexie('antigua');
    old.version(1).stores({ decks: 'id', games: 'id', archetypes: 'id, name', settings: 'id' });
    await old.table<Game>('games').add(game());
    await old.table<Archetype>('archetypes').add({ id: 'x', name: 'Dragapult ex', keyCards: [] });
    old.close();
    const data = await readLegacyData('antigua');
    expect(data).toMatchObject({ decks: [], tournaments: [], profiles: [] });
    expect(data?.games).toHaveLength(1);
    expect(data?.archetypes[0]?.icons).toEqual(['dragapult']);
    expect((await readLegacyData('antigua'))?.games).toHaveLength(1);
  });

  it('sin base antigua no crea ninguna', async () => {
    expect(await readLegacyData('no-existe')).toBeNull();
    expect(await Dexie.exists('no-existe')).toBe(false);
  });
});
