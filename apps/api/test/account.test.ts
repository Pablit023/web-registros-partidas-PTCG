import type { AccountRecord } from '@pokehub/domain/social';
import { TABLE_NAMES } from '@pokehub/domain/sync';
import { sql } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { archetype, deck, game, owned, tournament, want } from './fixtures';
import { Client, PASSWORD, signedIn, testApp, type TestApp } from './helpers';

describe('tus datos', () => {
  let t: TestApp;
  let ana: Client;
  let bea: Client;
  const rows = {
    decks: deck({ rawText: 'rastro-de-ana' }),
    archetypes: archetype(),
    tournaments: tournament(),
    games: game(),
    profiles: { id: 'misty', username: 'Misty', createdAt: '2026-12-01T18:00:00.000Z' },
    collection: owned(),
    wants: want(),
  };

  beforeAll(async () => {
    t = await testApp();
    [ana, bea] = await Promise.all([signedIn(t, 'Ana'), signedIn(t, 'Bea')]);
    for (const client of [ana, bea]) {
      const changes = TABLE_NAMES.map((table) => ({ op: 'put', table, value: rows[table] }));
      await client.post('/me/changes', { changes });
    }
    await ana.put('/me/friends/bea', {});
    await bea.post('/me/friends/ana/accept', {});
    await ana.patch('/me/people/privacy', { deck: 'public' });
  });
  afterAll(() => t.close());

  /** Cuántas filas de cada tabla hablan de una cuenta, mirando todas las que hay. */
  async function traces(id: string): Promise<string[]> {
    const { rows: tables } = (await t.database.db.execute(
      sql`select table_name as name from information_schema.tables where table_schema = 'public'`,
    )) as { rows: { name: string }[] };
    const found: string[] = [];
    for (const { name } of tables) {
      const { rows: hits } = (await t.database.db.execute(
        sql`select 1 from ${sql.identifier(name)} as x where x::text like ${`%${id}%`} limit 1`,
      )) as { rows: unknown[] };
      if (hits.length > 0) found.push(name);
    }
    return found.sort();
  }
  const idOf = async (client: Client) =>
    (await client.get('/auth/session')).json().user.id as string;

  it('la descarga trae los datos de la cuenta, sin nada que sirva para entrar', async () => {
    const response = await ana.get('/me/account');
    const account = response.json() as AccountRecord;
    expect(account).toMatchObject({
      username: 'Ana',
      email: ana.email,
      people: { friends: ['Bea'], privacy: { deck: 'public' } },
    });
    expect(account.sessions).toHaveLength(1);
    expect(Object.keys(account.sessions[0] ?? {}).sort()).toEqual([
      'createdAt',
      'expiresAt',
      'userAgent',
    ]);
    expect(response.body).not.toContain(bea.email);
    expect((await new Client(t).get('/me/account')).statusCode).toBe(401);
  });

  it('borrar la cuenta pide la contraseña', async () => {
    const wrong = await ana.post('/auth/delete-account', { password: 'no es esta' });
    expect(wrong.json().error.code).toBe('wrong_credentials');
    expect(
      (await new Client(t).post('/auth/delete-account', { password: PASSWORD })).statusCode,
    ).toBe(401);
    expect((await ana.get('/me/state')).statusCode).toBe(200);
  });

  it('al borrarla no queda nada suyo, y lo de los demás sigue igual', async () => {
    const [anaId, beaId] = [await idOf(ana), await idOf(bea)];
    const tablet = new Client(t, 'Ana');
    await tablet.post('/auth/sign-in', { email: ana.email, password: PASSWORD });
    // Con un enlace de cambio de contraseña pendiente.
    await ana.post('/auth/request-password-reset', { email: ana.email });
    expect((await traces(anaId)).length).toBeGreaterThan(8);
    const before = await bea.get('/me/data/decks');

    expect((await ana.post('/auth/delete-account', { password: PASSWORD })).statusCode).toBe(200);
    expect(await traces(anaId)).toEqual([]);
    expect((await tablet.get('/me/state')).statusCode).toBe(401);
    expect((await bea.get('/users/ana')).statusCode).toBe(404);
    expect((await bea.get('/me/people')).json().friends).toEqual([]);
    expect((await bea.get('/me/data/decks')).body).toBe(before.body);
    expect(await traces(beaId)).toContain('games');
    const again = await ana.post('/auth/sign-in', { email: ana.email, password: PASSWORD });
    expect(again.json().error.code).toBe('wrong_credentials');
  });
});
