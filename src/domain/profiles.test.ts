import { describe, expect, it } from 'vitest';
import {
  gamesOfProfile,
  isFriendProfile,
  isListed,
  isProfileFilter,
  lastDeck,
  profileId,
  profileSummary,
  profilesFromGames,
  visibleProfiles,
} from './profiles';
import type { Game } from './types';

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
    archetypeId: 'a1',
    detectedArchetypeId: 'a1',
    wentFirst: true,
    turns: 10,
    winReason: '',
    notes: '',
    log: '',
    opponentCards: [],
    ...overrides,
  };
}

const NOW = '2026-12-02T10:00:00.000Z';

describe('profileId', () => {
  it('quita los espacios de los bordes, junta los de dentro y pasa a minúsculas', () => {
    expect(profileId('  Pablolo23 ')).toBe('pablolo23');
    expect(profileId('ASH  Ketchum')).toBe('ash ketchum');
    expect(profileId('Éxito')).toBe(profileId('Éxito'));
  });
});

describe('profilesFromGames', () => {
  it('crea tu perfil y uno por rival, sin duplicados por mayúsculas o espacios', () => {
    const games = [
      game({ opponentName: 'Misty', playedAt: '2026-11-01T10:00:00.000Z' }),
      game({ opponentName: ' misty ', playedAt: '2026-11-03T10:00:00.000Z' }),
      game({ opponentName: 'Brock', playedAt: '2026-11-02T10:00:00.000Z' }),
      game({ opponentName: '' }),
    ];
    const profiles = profilesFromGames(games, 'Pablolo23', NOW);
    expect(profiles.map((p) => p.id).sort()).toEqual(['brock', 'misty', 'pablolo23']);
    const misty = profiles.find((p) => p.id === 'misty');
    // La forma de la partida más reciente, y la fecha de la primera.
    expect(misty).toEqual({
      id: 'misty',
      username: 'misty',
      createdAt: '2026-11-01T10:00:00.000Z',
    });
    expect(profiles.find((p) => p.id === 'pablolo23')?.createdAt).toBe('2026-11-01T10:00:00.000Z');
  });

  it('sin partidas, solo tu perfil', () => {
    expect(profilesFromGames([], 'Pablolo23', NOW)).toEqual([
      { id: 'pablolo23', username: 'Pablolo23', createdAt: NOW },
    ]);
  });
});

describe('lastDeck', () => {
  it('el tuyo es el de tu última partida', () => {
    const games = [
      game({ deckId: 'd1', deckName: 'Dragapult', playedAt: '2026-11-01T10:00:00.000Z' }),
      game({ deckId: 'd2', deckName: 'Gardevoir', playedAt: '2026-11-05T10:00:00.000Z' }),
    ];
    expect(lastDeck(games, true)).toEqual({
      kind: 'mine',
      deckId: 'd2',
      deckName: 'Gardevoir',
      playedAt: '2026-11-05T10:00:00.000Z',
    });
  });

  it('el de otra persona es el último que se le vio, saltando los desconocidos', () => {
    const games = [
      game({ archetypeId: 'a1', playedAt: '2026-11-01T10:00:00.000Z' }),
      game({ archetypeId: null, playedAt: '2026-11-05T10:00:00.000Z' }),
    ];
    expect(lastDeck(games, false)).toEqual({
      kind: 'opponent',
      archetypeId: 'a1',
      playedAt: '2026-11-01T10:00:00.000Z',
    });
    expect(lastDeck([game({ archetypeId: null })], false)).toBeNull();
  });
});

describe('profileSummary', () => {
  const games = [
    game({ opponentName: 'Misty', result: 'loss', playedAt: '2026-11-01T10:00:00.000Z' }),
    game({ opponentName: 'MISTY', result: 'win', playedAt: '2026-11-02T10:00:00.000Z' }),
    game({ opponentName: 'misty', result: 'win', playedAt: '2026-11-03T10:00:00.000Z' }),
    game({ opponentName: 'Brock', result: 'loss', playedAt: '2026-11-04T10:00:00.000Z' }),
  ];

  it('de otra persona: solo las partidas contra ella, con récord y rachas del enfrentamiento', () => {
    expect(gamesOfProfile(games, 'misty', false)).toHaveLength(3);
    const summary = profileSummary(games, 'misty', false);
    expect(summary.record).toMatchObject({ games: 3, wins: 2, losses: 1 });
    expect(summary.streaks.current).toMatchObject({ result: 'win', length: 2 });
    expect(summary.streaks.longestWin?.length).toBe(2);
    expect(summary.lastPlayedAt).toBe('2026-11-03T10:00:00.000Z');
  });

  it('el tuyo: todas las partidas', () => {
    const summary = profileSummary(games, 'pablolo23', true);
    expect(summary.games).toHaveLength(4);
    expect(summary.streaks.current).toMatchObject({ result: 'loss', length: 1 });
  });
});

describe('isListed', () => {
  const games = [
    game({ opponentName: 'Misty' }),
    game({ opponentName: 'misty' }),
    game({ opponentName: 'Brock' }),
  ];

  it('salen las personas con más de una partida, y tú siempre', () => {
    expect(isListed(profileSummary(games, 'misty', false), false)).toBe(true);
    expect(isListed(profileSummary(games, 'brock', false), false)).toBe(false);
    expect(isListed(profileSummary([], 'pablolo23', true), true)).toBe(true);
  });
});

describe('amigos en la lista', () => {
  const at = '2026-11-01T00:00:00.000Z';
  const row = (
    username: string,
    games: number,
    extra: { isMe?: boolean; isFriend?: boolean } = {},
  ) => {
    const all = Array.from({ length: games }, () => game({ opponentName: username }));
    const isMe = extra.isMe ?? false;
    return {
      profile: { id: profileId(username), username, createdAt: at, isFriend: extra.isFriend },
      isMe,
      summary: profileSummary(all, profileId(username), isMe),
    };
  };
  const rows = [
    row('Pablolo23', 0, { isMe: true, isFriend: true }),
    row('Misty', 1, { isFriend: true }),
    row('Brock', 1),
    row('Ash', 3),
    row('Gary', 0, { isFriend: true }),
  ];
  const names = (filter: 'all' | 'friends') =>
    visibleProfiles(rows, filter).map((r) => r.profile.username);

  it('los amigos salen en la lista aunque hayas jugado solo una vez (o ninguna)', () => {
    expect(isListed(rows[1]!.summary, false, true)).toBe(true);
    expect(isListed(rows[2]!.summary, false)).toBe(false);
    expect(names('all')).toEqual(['Pablolo23', 'Misty', 'Ash', 'Gary']);
  });

  it('el filtro de amigos enseña solo a tus amigos, nunca a ti', () => {
    expect(names('friends')).toEqual(['Misty', 'Gary']);
    expect(isFriendProfile(rows[0]!.profile, true)).toBe(false);
  });

  it('reconoce los valores del filtro', () => {
    expect(isProfileFilter('friends')).toBe(true);
    expect(isProfileFilter('all')).toBe(true);
    expect(isProfileFilter('amigos')).toBe(false);
    expect(isProfileFilter(null)).toBe(false);
  });
});
