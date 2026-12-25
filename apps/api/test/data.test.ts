import { randomUUID } from 'node:crypto';
import { type Change, TABLE_NAMES } from '@pokehub/domain/sync';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { archetype, deck, game, owned, tournament, want } from './fixtures';
import { Client, signedIn, testApp, type TestApp } from './helpers';

const change = (client: Client, ...changes: Change[]) => client.post('/me/changes', { changes });
const items = async (client: Client, table: string) =>
  (await client.get(`/me/data/${table}`)).json().items;

describe('datos de una cuenta', () => {
  let t: TestApp;
  let ana: Client;
  let bea: Client;
  beforeAll(async () => {
    t = await testApp();
    [ana, bea] = await Promise.all([signedIn(t, 'Ana'), signedIn(t, 'Bea')]);
  });
  afterAll(() => t.close());

  it('una cuenta nueva empieza con su nombre, su ficha y los mazos del meta', async () => {
    const leo = await signedIn(t, 'Leo');
    expect((await leo.get('/me/state')).json()).toEqual({
      revision: 0,
      settings: { playerName: 'Leo' },
    });
    expect(await items(leo, 'profiles')).toMatchObject([{ id: 'leo', username: 'Leo' }]);
    expect((await items(leo, 'archetypes')).length).toBeGreaterThan(10);
    expect(await items(leo, 'games')).toEqual([]);
  });

  it('guarda y devuelve cada cosa igual que llegó', async () => {
    const d = deck({ icons: ['dragapult'] });
    const a = archetype();
    const c = tournament({ placement: 3 });
    const g = game({ deckId: d.id, archetypeId: a.id, tournamentId: c.id, round: 2 });
    const response = await change(
      ana,
      { op: 'put', table: 'decks', value: d },
      { op: 'put', table: 'archetypes', value: a },
      { op: 'put', table: 'tournaments', value: c },
      { op: 'put', table: 'games', value: g },
    );
    expect(response.json()).toEqual({ revision: 1 });
    expect((await ana.get(`/me/data/decks/${d.id}`)).json()).toEqual(d);
    expect((await ana.get(`/me/data/archetypes/${a.id}`)).json()).toEqual(a);
    expect((await ana.get(`/me/data/tournaments/${c.id}`)).json()).toEqual(c);
    expect((await ana.get(`/me/data/games/${g.id}`)).json()).toEqual(g);
  });

  it('sin entrar no hay nada', async () => {
    const nobody = new Client(t);
    const responses = [
      await nobody.get('/me/state'),
      ...(await Promise.all(TABLE_NAMES.map((table) => nobody.get(`/me/data/${table}`)))),
      await nobody.get(`/me/data/games/${randomUUID()}`),
      await change(nobody, { op: 'delete', table: 'games', id: randomUUID() }),
    ];
    for (const response of responses) expect(response.statusCode).toBe(401);
  });

  it('nadie puede leer, cambiar ni borrar lo de otra persona', async () => {
    const mine = {
      decks: deck(),
      archetypes: archetype(),
      tournaments: tournament(),
      games: game(),
      profiles: { id: 'misty', username: 'Misty', createdAt: '2026-12-01T18:00:00.000Z' },
      collection: owned(),
      wants: want(),
    };
    await change(
      ana,
      ...TABLE_NAMES.map((table) => ({ op: 'put', table, value: mine[table] }) as Change),
    );
    for (const table of TABLE_NAMES) {
      const { id } = mine[table];
      const before = (await ana.get(`/me/data/${table}/${id}`)).body;
      // Leer.
      expect((await bea.get(`/me/data/${table}/${id}`)).statusCode).toBe(404);
      expect((await items(bea, table)).map((row: { id: string }) => row.id)).not.toContain(id);
      // Borrar.
      await change(bea, { op: 'delete', table, id });
      // Escribir encima con el mismo id crea la suya, sin tocar la de Ana.
      await change(bea, {
        op: 'put',
        table,
        value: { ...mine[table], ownerId: 'otra' },
      } as unknown as Change);
      expect((await ana.get(`/me/data/${table}/${id}`)).body).toBe(before);
    }
  });

  it('no deja apuntar una partida a un mazo, un torneo o un mazo del meta ajenos', async () => {
    const d = deck();
    const a = archetype();
    const c = tournament();
    await change(
      ana,
      { op: 'put', table: 'decks', value: d },
      { op: 'put', table: 'archetypes', value: a },
      { op: 'put', table: 'tournaments', value: c },
    );
    for (const reference of [
      { deckId: d.id },
      { archetypeId: a.id },
      { detectedArchetypeId: a.id },
      { tournamentId: c.id },
    ]) {
      const response = await change(bea, { op: 'put', table: 'games', value: game(reference) });
      expect(response.statusCode).toBe(400);
    }
    const active = await change(bea, { op: 'settings', value: { activeTournamentId: c.id } });
    expect(active.statusCode).toBe(400);
  });

  it('una partida conserva su mazo aunque se borre', async () => {
    const d = deck();
    const g = game({ deckId: d.id });
    await change(
      ana,
      { op: 'put', table: 'decks', value: d },
      { op: 'put', table: 'games', value: g },
    );
    await change(ana, { op: 'delete', table: 'decks', id: d.id });
    const edited = { ...g, notes: 'otra nota' };
    const response = await change(ana, { op: 'put', table: 'games', value: edited });
    expect(response.statusCode).toBe(200);
    expect((await ana.get(`/me/data/games/${g.id}`)).json()).toEqual(edited);
  });

  it('borrar un torneo o un mazo del meta suelta solo sus partidas', async () => {
    const a = archetype();
    const c = tournament();
    const g = game({ archetypeId: a.id, tournamentId: c.id, round: 1 });
    // Bea tiene el mismo torneo y la misma partida, con los mismos ids.
    for (const client of [ana, bea]) {
      await change(
        client,
        { op: 'put', table: 'archetypes', value: a },
        { op: 'put', table: 'tournaments', value: c },
        { op: 'put', table: 'games', value: g },
        { op: 'settings', value: { activeTournamentId: c.id } },
      );
    }
    await change(
      ana,
      { op: 'delete', table: 'tournaments', id: c.id },
      { op: 'delete', table: 'archetypes', id: a.id },
    );
    expect((await ana.get(`/me/data/games/${g.id}`)).json()).toMatchObject({
      archetypeId: null,
      tournamentId: null,
      round: null,
    });
    expect((await ana.get('/me/state')).json().settings.activeTournamentId).toBeNull();
    expect((await bea.get(`/me/data/games/${g.id}`)).json()).toEqual(g);
    expect((await bea.get('/me/state')).json().settings.activeTournamentId).toBe(c.id);
  });

  it('solo hay un mazo actual', async () => {
    const [one, two] = [deck({ isCurrent: true }), deck({ isCurrent: true })];
    await change(ana, { op: 'put', table: 'decks', value: one });
    await change(ana, { op: 'put', table: 'decks', value: two });
    const current = (await items(ana, 'decks')).filter((d: { isCurrent: boolean }) => d.isCurrent);
    expect(current.map((d: { id: string }) => d.id)).toEqual([two.id]);
  });

  it('si un cambio falla no se guarda ninguno', async () => {
    const good = game();
    const before = (await ana.get('/me/state')).json();
    const response = await change(
      ana,
      { op: 'put', table: 'games', value: good },
      { op: 'put', table: 'games', value: game({ deckId: randomUUID() }) },
    );
    expect(response.statusCode).toBe(400);
    expect((await ana.get(`/me/data/games/${good.id}`)).statusCode).toBe(404);
    expect((await ana.get('/me/state')).json()).toEqual(before);
  });

  it('dos cambios a la vez se guardan los dos', async () => {
    const { revision } = (await bea.get('/me/state')).json();
    const responses = await Promise.all(
      Array.from({ length: 5 }, () => change(bea, { op: 'put', table: 'games', value: game() })),
    );
    expect(responses.map((r) => r.json().revision).sort((a, b) => a - b)).toEqual([
      ...Array.from({ length: 5 }, (_, i) => revision + i + 1),
    ]);
  });

  it('pagina los listados', async () => {
    const eva = await signedIn(t, 'Eva');
    const games = Array.from({ length: 5 }, () => game());
    await change(eva, ...games.map((value) => ({ op: 'put', table: 'games', value }) as Change));
    const seen: string[] = [];
    let next: string | null = null;
    do {
      const url: string = `/me/data/games?limit=2${next ? `&after=${next}` : ''}`;
      const page = (await eva.get(url)).json();
      expect(page.items.length).toBeLessThanOrEqual(2);
      seen.push(...page.items.map((g: { id: string }) => g.id));
      next = page.next;
    } while (next);
    expect(seen).toEqual(games.map((g) => g.id).sort());
  });

  it('rechaza datos que no valen', async () => {
    const bad = [
      { op: 'put', table: 'users', value: { id: randomUUID() } },
      { op: 'put', table: 'games', value: { ...game(), result: 'trampa' } },
      { op: 'put', table: 'games', value: { ...game(), id: "1' or '1'='1" } },
      { op: 'put', table: 'games', value: { ...game(), notes: 'x'.repeat(20_001) } },
      { op: 'put', table: 'games', value: { ...game(), notes: 'nulo \0' } },
      { op: 'put', table: 'profiles', value: { id: 'otro', username: 'Misty', createdAt: '2026' } },
      { op: 'put', table: 'collection', value: { ...owned(), id: 'otro' } },
      { op: 'put', table: 'collection', value: owned({ quantity: 0 }) },
      { op: 'put', table: 'collection', value: owned({ cardId: '../../sets' }) },
      { op: 'put', table: 'wants', value: want({ quantity: 0 }) },
      { op: 'put', table: 'wants', value: want({ id: 'sv06/130' }) },
      { op: 'put', table: 'wants', value: want({ notes: 'x'.repeat(201) }) },
      { op: 'delete', table: 'games', id: 'no-es-un-id' },
      { op: 'settings', value: { theme: 'rosa' } },
    ];
    for (const c of bad) {
      const response = await ana.post('/me/changes', { changes: [c] });
      expect([c.op, response.statusCode]).toEqual([c.op, 400]);
    }
    expect((await ana.get('/me/data/users')).statusCode).toBe(400);
    expect((await ana.get("/me/data/games/1'--")).statusCode).toBe(404);
  });

  it('un texto con código se guarda como texto', async () => {
    const notes = "'); drop table games; -- <img src=x onerror=alert(1)>";
    const g = game({ notes });
    await change(ana, { op: 'put', table: 'games', value: g });
    expect((await ana.get(`/me/data/games/${g.id}`)).json().notes).toBe(notes);
  });
});
