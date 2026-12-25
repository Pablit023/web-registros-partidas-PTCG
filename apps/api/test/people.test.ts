import type { People } from '@pokehub/domain/social';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { Client, signedIn, testApp, type TestApp } from './helpers';

const people = async (client: Client): Promise<People> => (await client.get('/me/people')).json();
const search = async (client: Client, q: string) =>
  (await client.get(`/me/people/search?q=${encodeURIComponent(q)}`)).json().people;

describe('amigos', () => {
  let t: TestApp;
  let ana: Client;
  let bea: Client;
  let leo: Client;
  beforeAll(async () => {
    t = await testApp();
    [ana, bea, leo] = await Promise.all([
      signedIn(t, 'Ana'),
      signedIn(t, 'Bea'),
      signedIn(t, 'Leo'),
    ]);
  });
  beforeEach(() => t.database.db.execute('truncate friendships, blocks, privacy'));
  afterAll(() => t.close());

  it('se piden, se aceptan y se dejan', async () => {
    expect((await ana.put('/me/friends/BEA', {})).json()).toMatchObject({ sent: ['Bea'] });
    expect(await people(bea)).toMatchObject({ received: ['Ana'], friends: [] });
    await bea.post('/me/friends/ana/accept', {});
    expect(await people(ana)).toMatchObject({ friends: ['Bea'], sent: [] });
    expect(await people(bea)).toMatchObject({ friends: ['Ana'], received: [] });
    await ana.delete('/me/friends/bea');
    expect(await people(bea)).toMatchObject({ friends: [], received: [], sent: [] });
  });

  it('solo acepta quien recibe la solicitud', async () => {
    await ana.put('/me/friends/bea', {});
    expect((await ana.post('/me/friends/bea/accept', {})).statusCode).toBe(404);
    expect((await leo.post('/me/friends/ana/accept', {})).statusCode).toBe(404);
    expect((await leo.post('/me/friends/bea/accept', {})).statusCode).toBe(404);
    // Pedirla otra vez no la acepta, ni borrar entre otros dos la quita.
    await ana.put('/me/friends/bea', {});
    await leo.delete('/me/friends/bea');
    expect(await people(bea)).toMatchObject({ received: ['Ana'], friends: [] });
  });

  it('si los dos se la mandan, son amigos', async () => {
    await Promise.all([ana.put('/me/friends/bea', {}), bea.put('/me/friends/ana', {})]);
    expect((await people(ana)).friends).toEqual(['Bea']);
    expect((await people(bea)).friends).toEqual(['Ana']);
  });

  it('se puede rechazar y cancelar', async () => {
    await ana.put('/me/friends/bea', {});
    await bea.delete('/me/friends/ana');
    expect((await people(ana)).sent).toEqual([]);
    await ana.put('/me/friends/bea', {});
    await ana.delete('/me/friends/bea');
    expect((await people(bea)).received).toEqual([]);
  });

  it('a ti no te puedes pedir ni bloquear', async () => {
    expect((await ana.put('/me/friends/ana', {})).statusCode).toBe(409);
    expect((await ana.put('/me/blocks/ana', {})).statusCode).toBe(409);
  });

  it('una persona bloqueada no te encuentra ni te puede pedir amistad', async () => {
    await ana.put('/me/friends/bea', {});
    await bea.post('/me/friends/ana/accept', {});
    expect((await ana.put('/me/blocks/bea', {})).json()).toMatchObject({
      friends: [],
      blocked: ['Bea'],
    });
    expect(await search(bea, 'ana')).toEqual([]);
    // Igual que si no existiera, y sin decirle que está bloqueada.
    const blocked = await bea.put('/me/friends/ana', {});
    const unknown = await bea.put('/me/friends/nadie', {});
    expect([blocked.statusCode, blocked.body]).toEqual([404, unknown.body]);
    expect(await people(bea)).toMatchObject({ friends: [], blocked: [] });
    // Tampoco puede quitarse el bloqueo.
    await bea.delete('/me/blocks/ana');
    expect(await search(bea, 'ana')).toEqual([]);
    await ana.delete('/me/blocks/bea');
    expect(await search(bea, 'ana')).toEqual([{ username: 'Ana', relation: 'none' }]);
  });

  it('la búsqueda solo devuelve el nombre y la relación', async () => {
    await bea.put('/me/friends/ana', {});
    expect(await search(ana, 'BE')).toEqual([{ username: 'Bea', relation: 'received' }]);
    expect(await search(ana, 'ana')).toEqual([]);
    for (const wild of ['%%', '__', '\\\\', "' or 1=1"])
      expect(await search(ana, wild)).toEqual([]);
    expect((await ana.get('/me/people/search?q=b')).statusCode).toBe(400);
  });

  it('quien no quiere aparecer no sale ni recibe solicitudes, pero puede mandarlas', async () => {
    const saved = await bea.patch('/me/people/privacy', { searchable: false });
    expect(saved.json().privacy.searchable).toBe(false);
    expect(await search(ana, 'bea')).toEqual([]);
    expect((await ana.put('/me/friends/bea', {})).statusCode).toBe(404);
    await bea.put('/me/friends/ana', {});
    expect((await ana.post('/me/friends/bea/accept', {})).json().friends).toEqual(['Bea']);
  });

  it('sin entrar no se puede nada', async () => {
    const nobody = new Client(t);
    const responses = await Promise.all([
      nobody.get('/me/people'),
      nobody.get('/me/people/search?q=ana'),
      nobody.patch('/me/people/privacy', { searchable: false }),
      nobody.put('/me/friends/ana', {}),
      nobody.post('/me/friends/ana/accept', {}),
      nobody.delete('/me/friends/ana'),
      nobody.put('/me/blocks/ana', {}),
      nobody.delete('/me/blocks/ana'),
    ]);
    for (const response of responses) expect(response.statusCode).toBe(401);
  });
});
