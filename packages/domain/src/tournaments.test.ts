import { describe, expect, it } from 'vitest';
import {
  formatRecord,
  gamesInScope,
  nextRound,
  scopeFromValue,
  scopeToValue,
  tournamentSummary,
} from './tournaments';
import type { Game } from './types';

const game = (id: string, tournamentId: string | null, round: number | null = null) =>
  ({ id, tournamentId, round }) as Game;

const games = [
  game('normal', null),
  game('antigua', undefined as unknown as null),
  game('t1-r1', 't1', 1),
  game('t1-r2', 't1', 2),
  game('t2-r1', 't2', 1),
];

describe('gamesInScope', () => {
  it('separa las partidas normales de las de torneo', () => {
    expect(gamesInScope(games, 'all')).toHaveLength(5);
    expect(gamesInScope(games, 'casual').map((g) => g.id)).toEqual(['normal', 'antigua']);
    expect(gamesInScope(games, 'tournaments')).toHaveLength(3);
    expect(gamesInScope(games, { tournamentId: 't1' }).map((g) => g.id)).toEqual([
      't1-r1',
      't1-r2',
    ]);
  });
});

describe('nextRound', () => {
  it('sigue con la ronda siguiente a la última', () => {
    expect(nextRound(games, 't1')).toBe(3);
    expect(nextRound(games, 'nuevo')).toBe(1);
    expect(nextRound([game('sin-ronda', 't3', null)], 't3')).toBe(1);
  });
});

describe('ámbito en un select', () => {
  it('ida y vuelta', () => {
    for (const scope of ['all', 'casual', 'tournaments', { tournamentId: 'abc' }] as const) {
      expect(scopeFromValue(scopeToValue(scope))).toEqual(scope);
    }
    expect(scopeFromValue('cualquier cosa')).toBe('all');
  });
});

describe('tournamentSummary', () => {
  const archetypes = [
    { id: 'a1', name: 'Gardevoir ex', keyCards: [], icons: ['gardevoir'] },
    { id: 'a2', name: 'Charizard ex', keyCards: [] },
  ];
  let minute = 0;
  const played = (round: number | null, result: Game['result'], extra: Partial<Game> = {}) =>
    ({
      id: crypto.randomUUID(),
      tournamentId: 't1',
      round,
      result,
      status: result === null ? 'in_progress' : 'finished',
      playedAt: `2026-12-01T10:${String(minute++).padStart(2, '0')}:00.000Z`,
      opponentName: `Rival ${round}`,
      archetypeId: 'a1',
      deckName: 'Dragapult ex',
      ...extra,
    }) as Game;

  it('cuenta cada partida como una ronda en Bo1', () => {
    const summary = tournamentSummary(
      [played(2, 'loss'), played(1, 'win'), played(3, 'tie')],
      archetypes,
    );
    expect(summary.rounds.map((r) => r.round)).toEqual([1, 2, 3]);
    expect(summary.rounds.map((r) => r.result)).toEqual(['win', 'loss', 'tie']);
    expect(summary.roundRecord).toEqual({ wins: 1, losses: 1, ties: 1 });
    expect(summary.gameRecord).toEqual({ wins: 1, losses: 1, ties: 1 });
  });

  it('agrupa las partidas de un Bo3 por ronda: un 2-1 es una ronda ganada', () => {
    const summary = tournamentSummary(
      [
        played(1, 'win'),
        played(1, 'loss'),
        played(1, 'win'),
        played(2, 'loss', { archetypeId: 'a2' }),
        played(2, 'loss', { archetypeId: 'a2' }),
      ],
      archetypes,
    );
    expect(summary.rounds).toHaveLength(2);
    expect(summary.rounds[0]?.games).toEqual({ wins: 2, losses: 1, ties: 0 });
    expect(summary.rounds[0]?.result).toBe('win');
    expect(summary.rounds[0]?.archetype?.name).toBe('Gardevoir ex');
    expect(summary.rounds[1]?.result).toBe('loss');
    expect(summary.rounds[1]?.archetype?.name).toBe('Charizard ex');
    expect(summary.roundRecord).toEqual({ wins: 1, losses: 1, ties: 0 });
    expect(summary.gameRecord).toEqual({ wins: 2, losses: 3, ties: 0 });
    expect(formatRecord(summary.roundRecord)).toBe('1-1');
  });

  it('da la ronda por empatada si las victorias igualan a las derrotas', () => {
    const summary = tournamentSummary(
      [played(1, 'win'), played(1, 'loss'), played(1, 'tie')],
      archetypes,
    );
    expect(summary.rounds[0]?.result).toBe('tie');
    expect(summary.roundRecord).toEqual({ wins: 0, losses: 0, ties: 1 });
    expect(formatRecord(summary.rounds[0]!.games)).toBe('1-1-1');
  });

  it('deja sin resultado las rondas en curso y no las cuenta', () => {
    const summary = tournamentSummary([played(1, 'win'), played(2, null)], archetypes);
    expect(summary.rounds[1]?.result).toBeNull();
    expect(summary.roundRecord).toEqual({ wins: 1, losses: 0, ties: 0 });
  });

  it('acepta rondas sin rival, sin mazo rival o sin número', () => {
    const summary = tournamentSummary(
      [
        played(1, 'win', { opponentName: '  ', archetypeId: null }),
        played(null, 'loss', { archetypeId: 'borrado' }),
        played(null, 'win'),
      ],
      archetypes,
    );
    expect(summary.rounds).toHaveLength(3);
    expect(summary.rounds[0]?.opponentName).toBe('');
    expect(summary.rounds[0]?.archetype).toBeNull();
    expect(summary.rounds[1]?.round).toBeNull();
    expect(summary.rounds[1]?.archetype).toBeNull();
    expect(summary.roundRecord).toEqual({ wins: 2, losses: 1, ties: 0 });
  });

  it('lista mis mazos del más jugado al menos', () => {
    const summary = tournamentSummary(
      [played(1, 'win', { deckName: 'Gardevoir ex' }), played(2, 'win'), played(3, 'win')],
      archetypes,
    );
    expect(summary.decks).toEqual(['Dragapult ex', 'Gardevoir ex']);
    expect(tournamentSummary([], archetypes)).toEqual({
      rounds: [],
      roundRecord: { wins: 0, losses: 0, ties: 0 },
      gameRecord: { wins: 0, losses: 0, ties: 0 },
      decks: [],
    });
  });
});
