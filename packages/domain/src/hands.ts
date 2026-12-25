// Manos iniciales: repartirlas como en una partida y calcular con qué frecuencia sale lo que se busca.

import { PRIZE_COUNT } from './prizes';

export const HAND_SIZE = 7;
/** Con menos no hay para la mano y los Premios. */
export const MIN_DECK = HAND_SIZE + PRIZE_COUNT;

/** Una carta del mazo, con todas sus copias. */
export interface HandCard {
  key: string;
  count: number;
  /** Si es un Pokémon Básico: sin ninguno en la mano hay mulligan. */
  isBasic: boolean;
}

/** Algo que se busca: tener al menos `min` copias, sumando las de cualquiera de estas cartas. */
export interface HandGoal {
  keys: string[];
  min: number;
}

export interface DealtHand {
  hand: string[];
  prizes: string[];
  /** Lo que queda en la baraja, por orden: la primera es la siguiente que se roba. */
  deck: string[];
  /** Las veces que hubo que volver a repartir por no tener ningún Básico. */
  mulligans: number;
}

const sum = (numbers: number[]) => numbers.reduce((total, n) => total + n, 0);

/** Si se puede empezar con este mazo. */
export const canStart = (cards: HandCard[]): boolean =>
  sum(cards.map((card) => card.count)) >= MIN_DECK && cards.some((c) => c.isBasic && c.count > 0);

/** Reparte una mano inicial, repitiendo hasta tener un Básico, y aparta los Premios. */
export function dealHand(cards: HandCard[], random: () => number = Math.random): DealtHand {
  if (!canStart(cards)) throw new Error('Con este mazo no se puede empezar');
  const basics = new Set(cards.filter((card) => card.isBasic).map((card) => card.key));
  const deck = cards.flatMap((card) => Array.from({ length: card.count }, () => card.key));
  for (let mulligans = 0; ; mulligans += 1) {
    for (let i = deck.length - 1; i > 0; i -= 1) {
      const j = Math.floor(random() * (i + 1));
      [deck[i], deck[j]] = [deck[j] as string, deck[i] as string];
    }
    if (deck.slice(0, HAND_SIZE).some((key) => basics.has(key))) {
      return {
        hand: deck.slice(0, HAND_SIZE),
        prizes: deck.slice(HAND_SIZE, MIN_DECK),
        deck: deck.slice(MIN_DECK),
        mulligans,
      };
    }
  }
}

/** Si unas cartas cumplen todo lo que se busca. Una carta solo cuenta para una cosa. */
export function meetsGoals(hand: string[], goals: HandGoal[]): boolean {
  return goals.every(({ keys, min }) => hand.filter((key) => keys.includes(key)).length >= min);
}

/** De cuántas formas se cogen `k` cartas de `n`. */
function choose(n: number, k: number): number {
  if (k < 0 || k > n) return 0;
  let ways = 1;
  for (let i = 1; i <= k; i += 1) ways = (ways * (n - k + i)) / i;
  return ways;
}

/** Con qué frecuencia una mano de 7 no tiene ningún Básico y hay que repetirla. */
export function mulliganOdds(cards: HandCard[]): number {
  const total = sum(cards.map((card) => card.count));
  const basics = sum(cards.filter((card) => card.isBasic).map((card) => card.count));
  return choose(total - basics, HAND_SIZE) / choose(total, HAND_SIZE);
}

/**
 * La probabilidad exacta de haber visto lo que se busca con la mano inicial y `draws` cartas más, ya
 * sin mulligans. Solo cuenta robar: lo que se busque con Entrenadores o Habilidades va aparte. Los
 * Premios no cambian nada, porque también se apartan al azar. Ninguna carta puede estar en dos metas.
 */
export function goalOdds(cards: HandCard[], goals: HandGoal[], draws = 0): number {
  const total = sum(cards.map((card) => card.count));
  const seen = Math.min(HAND_SIZE + draws, total);
  const searched = new Set(goals.flatMap((goal) => goal.keys));
  const groups = [
    ...goals.map(({ keys, min }) => ({ min, cards: cards.filter((c) => keys.includes(c.key)) })),
    { min: 0, cards: cards.filter((card) => !searched.has(card.key)) },
  ].map((group) => ({
    min: group.min,
    basics: sum(group.cards.filter((card) => card.isBasic).map((card) => card.count)),
    others: sum(group.cards.filter((card) => !card.isBasic).map((card) => card.count)),
  }));

  // ways[b][n]: de cuántas formas se han visto b Básicos y n cartas más cumpliendo cada meta.
  let ways = [[1]];
  for (const { min, basics, others } of groups) {
    const next: number[][] = [];
    ways.forEach((row, b) =>
      row.forEach((before, n) => {
        for (let i = 0; i <= basics && b + n + i <= seen; i += 1) {
          for (let j = Math.max(0, min - i); j <= others && b + n + i + j <= seen; j += 1) {
            const line = (next[b + i] ??= []);
            line[n + j] = (line[n + j] ?? 0) + before * choose(basics, i) * choose(others, j);
          }
        }
      }),
    );
    ways = next;
  }

  // De las cartas vistas, las 7 primeras tienen que llevar algún Básico: si no, había mulligan.
  let good = 0;
  ways.forEach((row, b) => {
    const count = row[seen - b] ?? 0;
    good += count * (1 - choose(seen - b, HAND_SIZE) / choose(seen, HAND_SIZE));
  });
  const kept = 1 - mulliganOdds(cards);
  return kept > 0 ? good / choose(total, seen) / kept : 0;
}
