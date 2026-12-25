import { randomUUID } from 'node:crypto';
import type { Backup } from '@pokehub/domain/sync';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { archetype, DATE, deck, game, owned, tournament, want } from './fixtures';
import { type Client, signedIn, testApp, type TestApp } from './helpers';

function backup(overrides: Partial<Backup> = {}): Backup {
  return {
    app: 'registro-partidas-ptcg',
    version: 1,
    exportedAt: DATE,
    decks: [],
    games: [],
    archetypes: [],
    settings: [],
    ...overrides,
  };
}

const items = async (client: Client, table: string) =>
  (await client.get(`/me/data/${table}?limit=500`)).json().items;
const state = async (client: Client) => (await client.get('/me/state')).json();

describe('traer una copia a la cuenta', () => {
  let t: TestApp;
  beforeAll(async () => {
    t = await testApp();
  });
  afterAll(() => t.close());

  it('suma lo de la copia a una cuenta nueva sin repetir los mazos del meta', async () => {
    const ana = await signedIn(t, 'Ana');
    const seeds = await items(ana, 'archetypes');
    const dragapult = archetype({ name: 'Dragapult ex', icons: [] });
    const mine = archetype({ name: 'Mi mazo raro' });
    const d = deck({ isCurrent: true });
    const c = tournament();
    const games = [
      game({ deckId: d.id, archetypeId: dragapult.id, tournamentId: c.id, round: 1 }),
      // El mazo se borró hace tiempo, y el mazo del meta y el torneo ya no están.
      game({
        deckId: randomUUID(),
        archetypeId: randomUUID(),
        tournamentId: randomUUID(),
        round: 2,
        opponentName: 'Brock',
      }),
    ];
    const data = backup({
      decks: [d],
      archetypes: [dragapult, mine],
      tournaments: [c],
      games,
      wants: [want(), want({ quantity: 4 })],
      collection: [owned(), owned({ quantity: 3 }), owned({ variant: 'reverse' })],
      settings: [{ id: 'settings', playerName: 'Ana23', theme: 'dark', activeTournamentId: c.id }],
    });
    const response = await ana.post('/me/import', { mode: 'merge', backup: data });
    expect(response.json()).toEqual({ revision: 1 });

    const after = await items(ana, 'archetypes');
    expect(after).toHaveLength(seeds.length + 1);
    const seed = after.find((a: { name: string }) => a.name === 'Dragapult ex');
    expect(seed).toMatchObject({ icons: ['dragapult'] });
    expect(seed.id).not.toBe(dragapult.id);

    const [first, second] = await Promise.all(
      games.map(async (g) => (await ana.get(`/me/data/games/${g.id}`)).json()),
    );
    expect(first).toEqual({ ...games[0], archetypeId: seed.id });
    expect(second).toEqual({ ...games[1], archetypeId: null, tournamentId: null, round: null });
    expect((await state(ana)).settings).toEqual({
      playerName: 'Ana23',
      theme: 'dark',
      activeTournamentId: c.id,
    });
    // Las fichas salen de las partidas, y la del nombre de la cuenta ya no hace falta.
    const profiles = await items(ana, 'profiles');
    expect(profiles.map((p: { id: string }) => p.id)).toEqual(['ana23', 'brock', 'misty']);

    // De un montón repetido se queda el último.
    expect(await items(ana, 'wants')).toEqual([want({ quantity: 4 })]);
    expect(await items(ana, 'collection')).toEqual([
      owned({ quantity: 3 }),
      owned({ variant: 'reverse' }),
    ]);

    // Repetir la importación no duplica nada.
    await ana.post('/me/import', { mode: 'merge', backup: data });
    expect(await items(ana, 'games')).toHaveLength(2);
    expect(await items(ana, 'archetypes')).toHaveLength(after.length);
    expect(await items(ana, 'collection')).toHaveLength(2);
    expect(await items(ana, 'decks')).toEqual([d]);
  });

  it('restaurar deja solo lo de la copia, y nada cambia en otra cuenta', async () => {
    const [leo, eva] = await Promise.all([signedIn(t, 'Leo'), signedIn(t, 'Eva')]);
    const old = game();
    for (const client of [leo, eva]) {
      await client.post('/me/changes', { changes: [{ op: 'put', table: 'games', value: old }] });
    }
    const fresh = game();
    await leo.post('/me/import', { mode: 'replace', backup: backup({ games: [fresh] }) });
    expect(await items(leo, 'games')).toEqual([fresh]);
    expect(await items(leo, 'archetypes')).toEqual([]);
    expect(await items(eva, 'games')).toEqual([old]);
    expect((await items(eva, 'archetypes')).length).toBeGreaterThan(10);
  });

  it('una copia que no vale no toca nada', async () => {
    const bea = await signedIn(t, 'Bea');
    const before = await items(bea, 'archetypes');
    for (const bad of [
      { ...backup(), app: 'otra' },
      backup({ games: [game({ result: 'x' as never })] }),
      backup({ decks: 'nada' as never }),
    ]) {
      const response = await bea.post('/me/import', { mode: 'replace', backup: bad });
      expect(response.statusCode).toBe(400);
    }
    expect(await items(bea, 'archetypes')).toEqual(before);
    expect((await state(bea)).revision).toBe(0);
  });

  it('aguanta miles de partidas', async () => {
    const mia = await signedIn(t, 'Mia');
    const games = Array.from({ length: 3000 }, () => game({ log: 'x'.repeat(2000) }));
    const response = await mia.post('/me/import', { mode: 'merge', backup: backup({ games }) });
    expect(response.statusCode).toBe(200);
  });
});
