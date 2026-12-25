import type { PublicProfile, SharedReplay, SharedReplayLog } from '@pokehub/domain/social';
import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { archetype, game } from './fixtures';
import { Client, signedIn, testApp, type TestApp } from './helpers';

/** Un log de Ana, que en TCG Live se llama AnaTCG, contra Misty_99. */
const LOG = [
  'Preparación',
  'Misty_99 ha robado 7 cartas de la mano inicial.',
  '- 7 cartas robadas.',
  'AnaTCG ha robado 7 cartas de la mano inicial.',
  '- 7 cartas robadas.',
  '   • Dreepy, Dreepy, Juez, Juez, Juez, Juez, Juez',
  'Misty_99 ha puesto en juego a Staryu en el Puesto Activo.',
  'AnaTCG ha puesto en juego a Dreepy en el Puesto Activo.',
  'Turno de AnaTCG',
  'El Dreepy de AnaTCG ha infligido 10 puntos de daño usando Roce contra el Staryu de Misty_99.',
  'El rival se ha rendido. AnaTCG ha ganado.',
].join('\n');

describe('repeticiones compartidas', () => {
  let t: TestApp;
  let ana: Client;
  let friend: Client;
  let stranger: Client;
  let blocked: Client;
  let visitor: Client;
  const meta = archetype({ name: 'Starmie ex', icons: ['starmie'] });
  const replay = game({ log: LOG, opponentName: 'Misty_99', archetypeId: meta.id });
  const older = game({ log: LOG, playedAt: '2026-11-01T10:00:00.000Z' });
  const noLog = game({ log: '' });
  const unknown = game({ log: 'Turno de Uno\nTurno de Misty_99' });
  const running = game({ log: LOG, status: 'in_progress', result: null });

  beforeAll(async () => {
    t = await testApp();
    [ana, friend, stranger, blocked] = await Promise.all([
      signedIn(t, 'Ana'),
      signedIn(t, 'Amiga'),
      signedIn(t, 'Ajena'),
      signedIn(t, 'Bloqueada'),
    ]);
    visitor = new Client(t);
    await friend.put('/me/friends/ana', {});
    await ana.post('/me/friends/amiga/accept', {});
    await stranger.put('/me/friends/ana', {});
    await ana.put('/me/blocks/bloqueada', {});
    await ana.post('/me/changes', {
      changes: [
        { op: 'put', table: 'archetypes', value: meta },
        ...[replay, older, noLog, unknown, running].map((value) => ({
          op: 'put',
          table: 'games',
          value,
        })),
      ],
    });
  });
  beforeEach(() => ana.patch('/me/people/privacy', { replays: 'private', history: 'public' }));
  afterAll(() => t.close());

  const open = (client: Client, id = replay.id) => client.get(`/users/ana/replays/${id}`);
  const statuses = async () =>
    (await Promise.all([visitor, stranger, blocked, friend, ana].map((c) => open(c)))).map(
      (response) => response.statusCode,
    );
  const feed = async (client: Client): Promise<SharedReplay[]> =>
    (await client.get('/me/friends/replays')).json().replays;

  it('empiezan en privado, aunque el historial sea público', async () => {
    expect(await statuses()).toEqual([404, 404, 404, 404, 200]);
    expect(await feed(friend)).toEqual([]);
    const profile = (await friend.get('/users/ana')).json() as PublicProfile;
    expect(profile.replays).toBeNull();
    expect(profile.history?.games).not.toHaveLength(0);
  });

  it('las ve quien toca', async () => {
    await ana.patch('/me/people/privacy', { replays: 'friends' });
    expect(await statuses()).toEqual([404, 404, 404, 200, 200]);
    await ana.patch('/me/people/privacy', { replays: 'public' });
    expect(await statuses()).toEqual([200, 200, 404, 200, 200]);
    // Solo salen juntas las de los amigos: una solicitud sin aceptar no lo es.
    expect(await feed(friend)).toHaveLength(2);
    expect(await feed(stranger)).toEqual([]);
    expect(await feed(ana)).toEqual([]);
  });

  it('al dejar de ser amigos se pierde el acceso al momento', async () => {
    await ana.patch('/me/people/privacy', { replays: 'friends' });
    const eva = await signedIn(t, 'Eva');
    await eva.put('/me/friends/ana', {});
    await ana.post('/me/friends/eva/accept', {});
    expect((await open(eva)).statusCode).toBe(200);
    await ana.delete('/me/friends/eva');
    expect((await open(eva)).statusCode).toBe(404);
    expect(await feed(eva)).toEqual([]);
  });

  it('el rival no sale por su nombre, ni las notas, ni cómo se llama el dueño en TCG Live', async () => {
    await ana.patch('/me/settings', { playerName: 'AnaTCG' });
    await ana.patch('/me/people/privacy', { replays: 'public' });
    const [one, profile, list] = await Promise.all([
      open(visitor),
      visitor.get('/users/ana'),
      friend.get('/me/friends/replays'),
    ]);
    for (const { body } of [one, profile, list]) {
      expect(body).not.toMatch(/misty|anatcg|nota privada|pikachu/i);
    }
    const shared = one.json() as SharedReplayLog;
    expect(shared).toEqual({
      id: replay.id,
      owner: 'Ana',
      playedAt: replay.playedAt,
      result: 'win',
      deckName: 'Dragapult ex',
      deckIcons: [],
      opponentDeck: { name: 'Starmie ex', icons: ['starmie'] },
      wentFirst: true,
      turns: 8,
      log: LOG.replaceAll('AnaTCG', 'Ana').replaceAll('Misty_99', 'Rival·'),
    });
  });

  it('solo salen las terminadas en las que se sabe quién es quién, y las últimas primero', async () => {
    await ana.patch('/me/people/privacy', { replays: 'public' });
    const profile = (await visitor.get('/users/ana')).json() as PublicProfile;
    expect(profile.replays?.map(({ id }) => id)).toEqual([replay.id, older.id]);
    expect(profile.replays?.[0]).not.toHaveProperty('log');
    for (const { id } of [noLog, unknown, running, { id: randomUUID() }]) {
      expect((await open(visitor, id)).statusCode).toBe(404);
    }
    expect((await visitor.get('/users/ana/replays/otra')).statusCode).toBe(400);
  });

  it('la partida de otra persona no se abre desde un perfil que sí se ve', async () => {
    await friend.post('/me/changes', { changes: [{ op: 'put', table: 'games', value: older }] });
    await ana.patch('/me/people/privacy', { replays: 'public' });
    const mine = game({ log: LOG });
    await friend.post('/me/changes', { changes: [{ op: 'put', table: 'games', value: mine }] });
    expect((await open(stranger, mine.id)).statusCode).toBe(404);
  });
});
