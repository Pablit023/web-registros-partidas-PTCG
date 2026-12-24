import { describe, expect, it } from 'vitest';
import {
  byArchetype,
  byArchetypeAndTurnOrder,
  byDeck,
  byDeckAndTurnOrder,
  byTurnOrder,
  detectionAccuracy,
  firstRate,
  matchupCell,
  matchupMatrix,
  overall,
  streaks,
  UNKNOWN_ARCHETYPE,
  winRateOverTime,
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

describe('primero o segundo', () => {
  const games = [
    game({ result: 'win', wentFirst: true }),
    game({ result: 'loss', wentFirst: true }),
    game({ result: 'win', wentFirst: false }),
    game({ result: 'win', wentFirst: false, archetypeId: 'a2' }),
    game({
      result: 'tie',
      wentFirst: true,
      deckId: 'd2',
      deckName: 'Raging Bolt',
      archetypeId: null,
    }),
    // Sin el dato de quién empezó: no cuenta en ninguna de estas tablas.
    game({ result: 'loss', wentFirst: null }),
    game({ result: 'win', wentFirst: null, deckId: 'd3', deckName: 'Lugia' }),
    // En curso: no cuenta para nada.
    game({ status: 'in_progress', result: null, wentFirst: true }),
  ];

  it('mide cuántas veces empecé y cuántas partidas no tienen el dato', () => {
    expect(firstRate(games)).toEqual({ known: 5, first: 3, second: 2, unknown: 2, rate: 3 / 5 });
  });

  it('no divide entre cero sin partidas', () => {
    expect(firstRate([])).toEqual({ known: 0, first: 0, second: 0, unknown: 0, rate: 0 });
  });

  it('parte cada mazo mío en primero y segundo, con la diferencia', () => {
    const rows = byDeckAndTurnOrder(games);
    expect(rows.map((r) => [r.key, r.games])).toEqual([
      ['d1', 4],
      ['d2', 1],
    ]);
    const [dragapult, bolt] = rows;
    expect(dragapult?.first).toMatchObject({ games: 2, wins: 1, winRate: 0.5 });
    expect(dragapult?.second).toMatchObject({ games: 2, wins: 2, winRate: 1 });
    expect(dragapult?.difference).toBe(-0.5);
    // Solo ha jugado yendo primero: sin diferencia.
    expect(bolt?.first).toMatchObject({ games: 1, ties: 1, winRate: 0 });
    expect(bolt?.second.games).toBe(0);
    expect(bolt?.difference).toBeNull();
  });

  it('deja fuera los mazos que solo tienen partidas sin el dato', () => {
    expect(byDeckAndTurnOrder(games).some((r) => r.key === 'd3')).toBe(false);
  });

  it('parte cada mazo rival en primero y segundo', () => {
    const rows = byArchetypeAndTurnOrder(games, archetypes);
    expect(rows.map((r) => [r.label, r.first.games, r.second.games])).toEqual([
      ['Gardevoir ex', 2, 1],
      ['Charizard ex', 0, 1],
      [UNKNOWN_ARCHETYPE, 1, 0],
    ]);
    expect(rows[0]?.difference).toBe(-0.5);
  });

  it('sus totales cuadran con «Según quién empieza»', () => {
    const [first, second] = byTurnOrder(games);
    const sum = (pick: (r: ReturnType<typeof byDeckAndTurnOrder>[number]) => number) =>
      byDeckAndTurnOrder(games).reduce((n, r) => n + pick(r), 0);
    expect(sum((r) => r.first.games)).toBe(first?.games);
    expect(sum((r) => r.second.games)).toBe(second?.games);
  });
});

describe('streaks', () => {
  const day = (n: number) => `2026-11-${String(n).padStart(2, '0')}T20:00:00.000Z`;

  it('sin partidas no hay rachas', () => {
    expect(streaks([])).toEqual({ current: null, longestWin: null, longestLoss: null });
  });

  it('todo victorias es una sola racha', () => {
    const games = [1, 2, 3, 4].map((n) => game({ playedAt: day(n), result: 'win' }));
    expect(streaks(games)).toEqual({
      current: { result: 'win', length: 4, from: day(1), to: day(4) },
      longestWin: { length: 4, from: day(1), to: day(4) },
      longestLoss: null,
    });
  });

  it('un empate corta la racha', () => {
    const games = [
      game({ playedAt: day(1), result: 'win' }),
      game({ playedAt: day(2), result: 'win' }),
      game({ playedAt: day(3), result: 'tie' }),
      game({ playedAt: day(4), result: 'win' }),
    ];
    const result = streaks(games);
    expect(result.current).toEqual({ result: 'win', length: 1, from: day(4), to: day(4) });
    expect(result.longestWin).toEqual({ length: 2, from: day(1), to: day(2) });
  });

  it('si la última partida es un empate no hay racha actual', () => {
    const games = [
      game({ playedAt: day(1), result: 'loss' }),
      game({ playedAt: day(2), result: 'tie' }),
    ];
    expect(streaks(games)).toEqual({
      current: null,
      longestWin: null,
      longestLoss: { length: 1, from: day(1), to: day(1) },
    });
  });

  it('ordena por fecha aunque las partidas lleguen desordenadas', () => {
    const games = [
      game({ playedAt: day(5), result: 'loss' }),
      game({ playedAt: day(1), result: 'win' }),
      game({ playedAt: day(4), result: 'loss' }),
      game({ playedAt: day(2), result: 'win' }),
      game({ playedAt: day(3), result: 'win' }),
    ];
    expect(streaks(games)).toEqual({
      current: { result: 'loss', length: 2, from: day(4), to: day(5) },
      longestWin: { length: 3, from: day(1), to: day(3) },
      longestLoss: { length: 2, from: day(4), to: day(5) },
    });
  });

  it('no cuenta las partidas en curso', () => {
    const games = [
      game({ playedAt: day(1), result: 'win' }),
      game({ playedAt: day(2), status: 'in_progress', result: null }),
      game({ playedAt: day(3), result: 'win' }),
    ];
    expect(streaks(games).current).toMatchObject({ result: 'win', length: 2 });
  });

  it('entre rachas igual de largas se queda con la más reciente', () => {
    const games = [
      game({ playedAt: day(1), result: 'win' }),
      game({ playedAt: day(2), result: 'win' }),
      game({ playedAt: day(3), result: 'loss' }),
      game({ playedAt: day(4), result: 'win' }),
      game({ playedAt: day(5), result: 'win' }),
    ];
    expect(streaks(games).longestWin).toEqual({ length: 2, from: day(4), to: day(5) });
  });
});

describe('winRateOverTime', () => {
  const day = (n: number) => `2026-11-${String(n).padStart(2, '0')}T20:00:00.000Z`;

  it('da el % acumulado partida a partida, por orden de fecha', () => {
    // Llegan desordenadas: lo que cuenta es la fecha.
    const points = winRateOverTime([
      game({ playedAt: day(3), result: 'win' }),
      game({ playedAt: day(1), result: 'win' }),
      game({ playedAt: day(2), result: 'loss' }),
      game({ playedAt: day(4), result: 'tie' }),
    ]);
    expect(points.map((p) => p.index)).toEqual([1, 2, 3, 4]);
    expect(points.map((p) => p.playedAt)).toEqual([day(1), day(2), day(3), day(4)]);
    expect(points.map((p) => p.result)).toEqual(['win', 'loss', 'win', 'tie']);
    expect(points.map((p) => p.cumulative)).toEqual([1, 0.5, 2 / 3, 0.5]);
  });

  it('calcula la ventana móvil con las últimas partidas', () => {
    const results = ['win', 'win', 'loss', 'loss', 'loss'] as const;
    const points = winRateOverTime(
      results.map((result, i) => game({ playedAt: day(i + 1), result })),
      { window: 3 },
    );
    expect(points.map((p) => p.rollingGames)).toEqual([1, 2, 3, 3, 3]);
    expect(points.map((p) => p.rolling)).toEqual([1, 1, 2 / 3, 1 / 3, 0]);
    expect(points.at(-1)?.cumulative).toBe(0.4);
  });

  it('usa una ventana de 10 partidas si no se dice otra', () => {
    const points = winRateOverTime(
      Array.from({ length: 12 }, (_, i) =>
        game({ playedAt: day(i + 1), result: i < 2 ? 'loss' : 'win' }),
      ),
    );
    expect(points.at(-1)?.rollingGames).toBe(10);
    expect(points.at(-1)?.rolling).toBe(1);
    expect(points.at(-1)?.cumulative).toBe(10 / 12);
  });

  it('filtra por mi mazo', () => {
    const games = [
      game({ playedAt: day(1), deckId: 'd1', result: 'win' }),
      game({ playedAt: day(2), deckId: 'd2', deckName: 'Gardevoir', result: 'loss' }),
      game({ playedAt: day(3), deckId: 'd1', result: 'loss' }),
      game({ playedAt: day(4), deckId: null, deckName: 'Sin guardar', result: 'win' }),
    ];
    expect(winRateOverTime(games, { deckKey: 'd1' }).map((p) => p.cumulative)).toEqual([1, 0.5]);
    expect(winRateOverTime(games, { deckKey: 'd2' }).map((p) => p.cumulative)).toEqual([0]);
    expect(winRateOverTime(games, { deckKey: 'Sin guardar' })).toHaveLength(1);
    expect(winRateOverTime(games)).toHaveLength(4);
  });

  it('no cuenta las partidas en curso', () => {
    const points = winRateOverTime([
      game({ playedAt: day(1), result: 'win' }),
      game({ playedAt: day(2), status: 'in_progress', result: null }),
    ]);
    expect(points).toHaveLength(1);
    expect(winRateOverTime([])).toEqual([]);
  });
});
