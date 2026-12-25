import type { PublicProfile } from '@pokehub/domain/social';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { archetype, deck, game, want } from './fixtures';
import { Client, signedIn, testApp, type TestApp } from './helpers';

describe('perfil', () => {
  let t: TestApp;
  let ana: Client;
  let friend: Client;
  let stranger: Client;
  let blocked: Client;
  let visitor: Client;
  const meta = archetype({ name: 'Gardevoir ex', icons: ['gardevoir'] });
  const current = deck({ isCurrent: true, icons: ['dragapult'] });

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
    // Alguien con una solicitud sin aceptar no es amigo.
    await stranger.put('/me/friends/ana', {});
    await ana.put('/me/blocks/bloqueada', {});
    const put = (table: string, value: object) => ({ op: 'put', table, value });
    await ana.post('/me/changes', {
      changes: [
        put('archetypes', meta),
        put('wants', want()),
        put(
          'wants',
          want({ id: 'me01-114', quantity: 1, notes: '', addedAt: '2026-12-02T18:00:00Z' }),
        ),
        put('decks', current),
        put('decks', deck({ name: 'Mazo secreto' })),
        put('games', game({ deckId: current.id, archetypeId: meta.id })),
        put('games', game({ result: 'loss', playedAt: '2026-11-01T10:00:00.000Z' })),
        put('games', game({ status: 'in_progress', result: null, deckName: 'En curso' })),
      ],
    });
  });
  beforeEach(() =>
    ana.patch('/me/people/privacy', { history: 'private', deck: 'private', wants: 'private' }),
  );
  afterAll(() => t.close());

  const profile = async (client: Client, query = ''): Promise<PublicProfile> =>
    (await client.get(`/users/ana${query}`)).json();
  /** Qué partes ve cada uno. */
  const parts = async (client: Client) => {
    const { history, deck: shown, wants } = await profile(client);
    return [history && 'history', shown && 'deck', wants && 'wants'].filter(Boolean);
  };

  it('una cuenta nueva no enseña nada', async () => {
    const nueva = await signedIn(t, 'Nueva');
    expect((await nueva.get('/me/people')).json().privacy).toEqual({
      searchable: true,
      history: 'private',
      deck: 'private',
      wants: 'private',
      replays: 'private',
    });
    for (const client of [visitor, stranger, friend]) {
      expect(await profile(client)).toMatchObject({
        username: 'Ana',
        history: null,
        deck: null,
        wants: null,
      });
    }
  });

  it('cada parte la ve quien toca', async () => {
    await ana.patch('/me/people/privacy', { history: 'friends' });
    await ana.patch('/me/people/privacy', { deck: 'public' });
    expect(await parts(visitor)).toEqual(['deck']);
    expect(await parts(stranger)).toEqual(['deck']);
    expect(await parts(friend)).toEqual(['history', 'deck']);
    expect(await parts(ana)).toEqual(['history', 'deck', 'wants']);
    expect((await profile(visitor)).relation).toBeNull();
    expect((await profile(stranger)).relation).toBe('sent');
    expect((await profile(friend)).relation).toBe('friends');
    expect((await profile(ana)).relation).toBe('me');
  });

  it('los wants los ve quien toca, sin la fecha y con los últimos primero', async () => {
    await ana.patch('/me/people/privacy', { wants: 'friends' });
    expect(await parts(visitor)).toEqual([]);
    expect(await parts(stranger)).toEqual([]);
    expect(await parts(friend)).toEqual(['wants']);
    expect(await parts(ana)).toContain('wants');
    await ana.patch('/me/people/privacy', { wants: 'public' });
    expect((await profile(visitor)).wants).toEqual([
      { id: 'me01-114', quantity: 1, notes: '' },
      { id: 'sv06-130', quantity: 2, notes: 'En español' },
    ]);
  });

  it('para quien está bloqueado el perfil no existe', async () => {
    await ana.patch('/me/people/privacy', { history: 'public', deck: 'public', wants: 'public' });
    const [hidden, unknown] = [
      await blocked.get('/users/ana'),
      await blocked.get('/users/no_existe'),
    ];
    expect([hidden.statusCode, hidden.body]).toEqual([404, unknown.body]);
  });

  it('al dejar de ser amigos se pierde el acceso al momento', async () => {
    await ana.patch('/me/people/privacy', { history: 'friends' });
    const eva = await signedIn(t, 'Eva');
    await eva.put('/me/friends/ana', {});
    await ana.post('/me/friends/eva/accept', {});
    expect(await parts(eva)).toEqual(['history']);
    await ana.delete('/me/friends/eva');
    expect(await parts(eva)).toEqual([]);
  });

  it('el historial no trae al rival, ni el log, ni las notas', async () => {
    await ana.patch('/me/people/privacy', { history: 'public', deck: 'public' });
    const response = await visitor.get('/users/ana');
    for (const secret of ['Misty', 'log privado', 'nota privada', 'Pikachu', 'secreto', '@']) {
      expect(response.body).not.toContain(secret);
    }
    const shown = response.json() as PublicProfile;
    expect(shown.history).toEqual({
      wins: 1,
      losses: 1,
      ties: 0,
      games: [
        {
          playedAt: '2026-12-01T18:00:00.000Z',
          result: 'win',
          deckName: 'Dragapult ex',
          deckIcons: ['dragapult'],
          opponentDeck: { name: 'Gardevoir ex', icons: ['gardevoir'] },
          wentFirst: true,
          turns: 8,
        },
        expect.objectContaining({ result: 'loss', opponentDeck: null }),
      ],
    });
    expect(shown.deck).toEqual({
      name: current.name,
      icons: ['dragapult'],
      cards: current.cards,
    });
  });

  it('puedo ver mi perfil como lo ven los demás, pero no el de otra persona', async () => {
    await ana.patch('/me/people/privacy', { history: 'friends' });
    expect((await profile(ana, '?as=public')).history).toBeNull();
    expect((await profile(ana, '?as=friends')).history).not.toBeNull();
    for (const as of ['me', 'friends']) {
      expect((await profile(stranger, `?as=${as}`)).history).toBeNull();
      expect((await profile(visitor, `?as=${as}`)).history).toBeNull();
    }
  });

  it('quien no quiere que lo encuentren y no enseña nada no aparece', async () => {
    await ana.patch('/me/people/privacy', { searchable: false });
    expect((await visitor.get('/users/ana')).statusCode).toBe(404);
    expect((await friend.get('/users/ana')).statusCode).toBe(200);
    await ana.patch('/me/people/privacy', { deck: 'public' });
    expect((await visitor.get('/users/ana')).statusCode).toBe(200);
    await ana.patch('/me/people/privacy', { searchable: true });
  });

  it('no acepta valores raros', async () => {
    const response = await ana.patch('/me/people/privacy', { history: 'todos' });
    expect(response.statusCode).toBe(400);
  });
});
