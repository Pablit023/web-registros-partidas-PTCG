import { describe, expect, it } from 'vitest';
import {
  canStart,
  dealHand,
  goalOdds,
  type HandCard,
  type HandGoal,
  meetsGoals,
  mulliganOdds,
} from './hands';

const card = (key: string, count: number, isBasic = false): HandCard => ({ key, count, isBasic });

const DECK = [
  card('dreepy', 4, true),
  card('budew', 3, true),
  card('drakloak', 4),
  card('ball', 4),
  card('rest', 45),
];

/** Azar repetible (mulberry32). */
function seeded(seed: number): () => number {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

describe('dealHand', () => {
  it('reparte 7 cartas con algún Básico, 6 Premios y el resto', () => {
    const random = seeded(1);
    for (let i = 0; i < 200; i += 1) {
      const { hand, prizes, deck } = dealHand(DECK, random);
      expect([hand.length, prizes.length, deck.length]).toEqual([7, 6, 47]);
      expect(hand.some((key) => key === 'dreepy' || key === 'budew')).toBe(true);
      const all = [...hand, ...prizes, ...deck];
      for (const { key, count } of DECK) {
        expect(all.filter((one) => one === key)).toHaveLength(count);
      }
    }
  });

  it('no reparte si no hay Básicos o faltan cartas', () => {
    expect(canStart([card('rest', 60)])).toBe(false);
    expect(canStart([card('dreepy', 12, true)])).toBe(false);
    expect(() => dealHand([card('rest', 60)])).toThrow();
  });
});

describe('meetsGoals', () => {
  const goals: HandGoal[] = [
    { keys: ['dreepy'], min: 2 },
    { keys: ['ball', 'rest'], min: 1 },
  ];
  it('pide todas las metas, y en cada una vale cualquiera de sus cartas', () => {
    expect(meetsGoals(['dreepy', 'dreepy', 'rest'], goals)).toBe(true);
    expect(meetsGoals(['dreepy', 'ball', 'rest'], goals)).toBe(false);
    expect(meetsGoals(['dreepy', 'dreepy', 'budew'], goals)).toBe(false);
  });
});

describe('probabilidades', () => {
  it('conoce el mulligan de siempre: con 4 Básicos en 60, el 60 %', () => {
    expect(mulliganOdds([card('a', 4, true), card('b', 56)])).toBeCloseTo(0.6005, 4);
    expect(mulliganOdds([card('a', 60, true)])).toBe(0);
  });

  it('sin mulligans posibles, es la hipergeométrica de siempre', () => {
    // 4 copias en 60, al menos una en 7: 39,95 %.
    const deck = [card('a', 4, true), card('b', 56, true)];
    expect(goalOdds(deck, [{ keys: ['a'], min: 1 }])).toBeCloseTo(0.3995, 4);
  });

  it('con un solo Básico en el mazo, siempre está en la mano', () => {
    const deck = [card('a', 2, true), card('b', 58)];
    expect(goalOdds(deck, [{ keys: ['a'], min: 1 }])).toBeCloseTo(1, 10);
    expect(goalOdds(deck, [])).toBeCloseTo(1, 10);
  });

  it('no puede salir lo que no cabe', () => {
    expect(goalOdds(DECK, [{ keys: ['dreepy'], min: 5 }], 10)).toBe(0);
  });

  it.each([
    [[{ keys: ['dreepy'], min: 1 }], 0],
    [[{ keys: ['dreepy', 'ball'], min: 2 }], 1],
    [
      [
        { keys: ['dreepy'], min: 1 },
        { keys: ['ball', 'drakloak'], min: 1 },
      ],
      3,
    ],
  ])('coincide con repartir muchas manos: %j y %i cartas más', (goals, draws) => {
    const random = seeded(7);
    const rounds = 20_000;
    let good = 0;
    for (let i = 0; i < rounds; i += 1) {
      const { hand, deck } = dealHand(DECK, random);
      if (meetsGoals([...hand, ...deck.slice(0, draws)], goals)) good += 1;
    }
    expect(Math.abs(good / rounds - goalOdds(DECK, goals, draws))).toBeLessThan(0.012);
  });
});
