import { describe, expect, it } from 'vitest';
import {
  byArchetype,
  byDeck,
  byTurnOrder,
  detectionAccuracy,
  matchupCell,
  matchupMatrix,
  overall,
  UNKNOWN_ARCHETYPE,
} from './stats';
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

const archetypes = [
  { id: 'a1', name: 'Gardevoir ex', keyCards: [] },
  { id: 'a2', name: 'Charizard ex', keyCards: [] },
];

describe('stats', () => {
  const games = [
    game({ result: 'win' }),
    game({ result: 'loss', wentFirst: false, detectedArchetypeId: null }),
    game({ result: 'win', archetypeId: null, detectedArchetypeId: 'a1' }),
    game({ status: 'in_progress', result: null }),
  ];

  it('cuenta solo las partidas terminadas', () => {
    expect(overall(games)).toMatchObject({ games: 3, wins: 2, losses: 1 });
  });

  it('agrupa por mazo rival y deja aparte los desconocidos', () => {
    const rates = byArchetype(games, archetypes);
    expect(rates.map((r) => [r.label, r.games, r.wins])).toEqual([
      ['Gardevoir ex', 2, 1],
      [UNKNOWN_ARCHETYPE, 1, 1],
    ]);
    expect(rates[0]?.winRate).toBe(0.5);
  });

  it('separa empezar primero y segundo', () => {
    expect(byTurnOrder(games).map((r) => [r.key, r.games])).toEqual([
      ['first', 2],
      ['second', 1],
    ]);
  });

  it('mide cuántas detecciones no se corrigieron', () => {
    expect(detectionAccuracy(games)).toEqual({ checked: 2, correct: 1 });
  });

  it('no divide entre cero sin partidas', () => {
    expect(overall([]).winRate).toBe(0);
  });
});

describe('matchupMatrix', () => {
  const games = [
    game({ result: 'win' }),
    game({ result: 'loss' }),
    game({ result: 'tie' }),
    game({ result: 'win', archetypeId: 'a2' }),
    game({ result: 'loss', deckId: 'd2', deckName: 'Raging Bolt' }),
    game({ result: 'win', deckId: 'd2', deckName: 'Raging Bolt', archetypeId: null }),
    // Un mazo rival que ya no está en la lista cuenta como desconocido.
    game({ result: 'loss', deckId: 'd2', deckName: 'Raging Bolt', archetypeId: 'borrado' }),
    game({ status: 'in_progress', result: null }),
  ];
  const matrix = matchupMatrix(games, archetypes);

  it('agrupa por mi mazo y el mazo rival, sin contar las partidas en curso', () => {
    expect(matchupCell(matrix, 'd1', 'a1')).toMatchObject({
      games: 3,
      wins: 1,
      losses: 1,
      ties: 1,
    });
    expect(matchupCell(matrix, 'd1', 'a2')).toMatchObject({ games: 1, wins: 1, winRate: 1 });
    expect(matchupCell(matrix, 'd2', 'a1')).toMatchObject({ games: 1, losses: 1, winRate: 0 });
    expect(matchupCell(matrix, 'd2', 'a2')).toBeUndefined();
  });

  it('junta en «Desconocido» las partidas sin mazo rival', () => {
    expect(matchupCell(matrix, 'd2', '')).toMatchObject({
      label: UNKNOWN_ARCHETYPE,
      games: 2,
      wins: 1,
      losses: 1,
    });
  });

  it('cuenta los empates como partidas no ganadas', () => {
    expect(matchupCell(matrix, 'd1', 'a1')?.winRate).toBeCloseTo(1 / 3);
  });

  it('ordena filas y columnas por número de partidas', () => {
    expect(matrix.decks.map((r) => r.key)).toEqual(['d1', 'd2']);
    expect(matrix.archetypes.map((r) => r.key)).toEqual(['a1', '', 'a2']);
  });

  it('sus totales coinciden con «Por mazo» y «Por mazo rival»', () => {
    expect(matrix.decks).toEqual(byDeck(games));
    expect(matrix.archetypes).toEqual(byArchetype(games, archetypes));
    expect(matrix.total).toEqual(overall(games));
    const sum = (key: string) =>
      matrix.decks.reduce((n, deck) => n + (matchupCell(matrix, deck.key, key)?.games ?? 0), 0);
    for (const column of matrix.archetypes) expect(sum(column.key)).toBe(column.games);
  });

  it('sale vacía sin partidas', () => {
    const empty = matchupMatrix([], archetypes);
    expect(empty.decks).toEqual([]);
    expect(empty.archetypes).toEqual([]);
    expect(empty.cells.size).toBe(0);
  });
});
