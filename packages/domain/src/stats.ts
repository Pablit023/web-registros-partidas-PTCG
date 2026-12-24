// Estadísticas de las partidas terminadas: victorias por mazo rival, por mazo propio y por turno, y rachas.

import type { Archetype, Game, GameResult } from './types';

export interface WinRate {
  key: string;
  label: string;
  games: number;
  wins: number;
  losses: number;
  ties: number;
  /** De 0 a 1. Los empates cuentan como partidas no ganadas. */
  winRate: number;
}

export const UNKNOWN_ARCHETYPE = 'Desconocido';

function emptyRate(key: string, label: string): WinRate {
  return { key, label, games: 0, wins: 0, losses: 0, ties: 0, winRate: 0 };
}

function addGame(rate: WinRate, game: Game) {
  rate.games += 1;
  if (game.result === 'win') rate.wins += 1;
  else if (game.result === 'loss') rate.losses += 1;
  else rate.ties += 1;
  rate.winRate = rate.wins / rate.games;
}

export function finishedGames(games: Game[]): Game[] {
  return games.filter((game) => game.status === 'finished' && game.result !== null);
}

export function overall(games: Game[]): WinRate {
  const rate = emptyRate('all', 'Total');
  for (const game of finishedGames(games)) addGame(rate, game);
  return rate;
}

function groupBy(games: Game[], keyOf: (game: Game) => [string, string]): WinRate[] {
  const groups = new Map<string, WinRate>();
  for (const game of finishedGames(games)) {
    const [key, label] = keyOf(game);
    let rate = groups.get(key);
    if (!rate) {
      rate = emptyRate(key, label);
      groups.set(key, rate);
    }
    addGame(rate, game);
  }
  return [...groups.values()].sort((a, b) => b.games - a.games || b.winRate - a.winRate);
}

/** Clave y nombre del mazo rival: los que no tienen mazo (o uno que ya no existe) van juntos. */
function archetypeKeyOf(names: Map<string, string>) {
  return (game: Game): [string, string] => {
    const name = game.archetypeId ? names.get(game.archetypeId) : undefined;
    return name ? [game.archetypeId ?? '', name] : ['', UNKNOWN_ARCHETYPE];
  };
}

/** Clave y nombre de mi mazo. */
export function deckKeyOf(game: Game): [string, string] {
  return [game.deckId ?? game.deckName, game.deckName || 'Sin mazo'];
}

export function byArchetype(games: Game[], archetypes: Archetype[]): WinRate[] {
  return groupBy(games, archetypeKeyOf(new Map(archetypes.map((a) => [a.id, a.name]))));
}

export function byDeck(games: Game[]): WinRate[] {
  return groupBy(games, deckKeyOf);
}

/** Por debajo de estas partidas, el porcentaje de un cruce se marca como poco fiable. */
export const LOW_SAMPLE = 3;

export interface MatchupMatrix {
  /** Filas: mis mazos, de más a menos partidas. Cada uno lleva su total (igual que byDeck). */
  decks: WinRate[];
  /** Columnas: los mazos rivales, de más a menos partidas, con su total (igual que byArchetype). */
  archetypes: WinRate[];
  /** Todas las partidas terminadas. */
  total: WinRate;
  /** Cada cruce que se ha jugado, por clave de mazo y clave de rival (ver matchupCell). */
  cells: Map<string, WinRate>;
}

function cellKey(deckKey: string, archetypeKey: string): string {
  return JSON.stringify([deckKey, archetypeKey]);
}

/** Matriz de enfrentamientos: cómo va cada uno de mis mazos contra cada mazo rival. */
export function matchupMatrix(games: Game[], archetypes: Archetype[]): MatchupMatrix {
  const archetypeOf = archetypeKeyOf(new Map(archetypes.map((a) => [a.id, a.name])));
  const cells = new Map<string, WinRate>();
  for (const game of finishedGames(games)) {
    const [deckKey] = deckKeyOf(game);
    const [archetypeKey, archetypeName] = archetypeOf(game);
    const key = cellKey(deckKey, archetypeKey);
    let rate = cells.get(key);
    if (!rate) {
      rate = emptyRate(archetypeKey, archetypeName);
      cells.set(key, rate);
    }
    addGame(rate, game);
  }
  return {
    decks: byDeck(games),
    archetypes: groupBy(games, archetypeOf),
    total: overall(games),
    cells,
  };
}

/** El cruce de un mazo mío con un rival, o undefined si no se ha jugado. */
export function matchupCell(
  matrix: MatchupMatrix,
  deckKey: string,
  archetypeKey: string,
): WinRate | undefined {
  return matrix.cells.get(cellKey(deckKey, archetypeKey));
}

export function byTurnOrder(games: Game[]): WinRate[] {
  return groupBy(
    games.filter((game) => game.wentFirst !== null),
    (game) => (game.wentFirst ? ['first', 'Empezando primero'] : ['second', 'Empezando segundo']),
  );
}

/** Cuántas veces empecé: las partidas sin el dato de quién empezó van aparte y no cuentan. */
export interface FirstRate {
  /** Partidas terminadas en las que se sabe quién empezó. */
  known: number;
  first: number;
  second: number;
  /** Partidas terminadas sin el dato de quién empezó (wentFirst === null). */
  unknown: number;
  /** De 0 a 1, sobre las partidas con el dato. */
  rate: number;
}

export function firstRate(games: Game[]): FirstRate {
  const finished = finishedGames(games);
  const first = finished.filter((game) => game.wentFirst === true).length;
  const second = finished.filter((game) => game.wentFirst === false).length;
  const known = first + second;
  return {
    known,
    first,
    second,
    unknown: finished.length - known,
    rate: known ? first / known : 0,
  };
}

/** Un mazo (mío o rival) partido en las partidas en que empecé y en las que no. */
export interface TurnOrderSplit {
  key: string;
  label: string;
  /** Partidas con el dato de quién empezó. */
  games: number;
  first: WinRate;
  second: WinRate;
  /** % yendo primero menos % yendo segundo, de -1 a 1; null si falta alguno de los dos. */
  difference: number | null;
}

function splitByTurnOrder(
  games: Game[],
  keyOf: (game: Game) => [string, string],
): TurnOrderSplit[] {
  const known = games.filter((game) => game.wentFirst !== null);
  const first = new Map(
    groupBy(
      known.filter((g) => g.wentFirst),
      keyOf,
    ).map((r) => [r.key, r]),
  );
  const second = new Map(
    groupBy(
      known.filter((g) => !g.wentFirst),
      keyOf,
    ).map((r) => [r.key, r]),
  );
  return groupBy(known, keyOf).map((total) => {
    const onFirst = first.get(total.key) ?? emptyRate(total.key, total.label);
    const onSecond = second.get(total.key) ?? emptyRate(total.key, total.label);
    return {
      key: total.key,
      label: total.label,
      games: total.games,
      first: onFirst,
      second: onSecond,
      difference: onFirst.games && onSecond.games ? onFirst.winRate - onSecond.winRate : null,
    };
  });
}

/** % de victorias yendo primero y yendo segundo con cada uno de mis mazos. */
export function byDeckAndTurnOrder(games: Game[]): TurnOrderSplit[] {
  return splitByTurnOrder(games, deckKeyOf);
}

/** % de victorias yendo primero y yendo segundo contra cada mazo rival. */
export function byArchetypeAndTurnOrder(games: Game[], archetypes: Archetype[]): TurnOrderSplit[] {
  return splitByTurnOrder(games, archetypeKeyOf(new Map(archetypes.map((a) => [a.id, a.name]))));
}

/** Una racha de victorias o de derrotas seguidas, con la fecha de su primera y su última partida. */
export interface Streak {
  length: number;
  /** playedAt de la primera partida de la racha. */
  from: string;
  /** playedAt de la última partida de la racha. */
  to: string;
}

export interface Streaks {
  /** La racha en la que estoy ahora: null si no hay partidas o la última fue un empate. */
  current: (Streak & { result: 'win' | 'loss' }) | null;
  /** La racha de victorias más larga; si hay varias igual de largas, la más reciente. */
  longestWin: Streak | null;
  /** La racha de derrotas más larga; si hay varias igual de largas, la más reciente. */
  longestLoss: Streak | null;
}

/**
 * Rachas de victorias y derrotas seguidas. Solo cuenta las partidas terminadas, las ordena por
 * fecha (no depende del orden en que lleguen) y un empate corta la racha.
 */
export function streaks(games: Game[]): Streaks {
  const ordered = finishedGames(games).sort((a, b) => a.playedAt.localeCompare(b.playedAt));
  let current = null as Streaks['current'];
  let longestWin: Streak | null = null;
  let longestLoss: Streak | null = null;
  for (const game of ordered) {
    if (game.result !== 'win' && game.result !== 'loss') {
      current = null;
      continue;
    }
    if (current?.result === game.result) {
      current = { ...current, length: current.length + 1, to: game.playedAt };
    } else {
      current = { result: game.result, length: 1, from: game.playedAt, to: game.playedAt };
    }
    const { result, ...streak } = current;
    if (result === 'win' && streak.length >= (longestWin?.length ?? 0)) longestWin = streak;
    if (result === 'loss' && streak.length >= (longestLoss?.length ?? 0)) longestLoss = streak;
  }
  return { current, longestWin, longestLoss };
}

/** Partidas que entran en la ventana móvil de la gráfica del % de victorias. */
export const WIN_RATE_WINDOW = 10;

/** Un punto de la gráfica del % de victorias: cómo iba todo después de una partida. */
export interface WinRatePoint {
  /** Número de la partida, desde 1, por orden de fecha. */
  index: number;
  playedAt: string;
  result: GameResult;
  /** % de victorias de todas las partidas hasta esta (incluida), de 0 a 1. */
  cumulative: number;
  /** % de victorias de las últimas `window` partidas hasta esta, de 0 a 1. */
  rolling: number;
  /** Cuántas partidas cuenta la ventana móvil: menos que `window` al principio. */
  rollingGames: number;
}

/**
 * Evolución del % de victorias, partida a partida y por orden de fecha (no depende del orden en
 * que lleguen): el acumulado y el de una ventana móvil, que reacciona antes a los cambios. Con
 * `deckKey` (la clave de deckKeyOf) solo cuenta las partidas con ese mazo mío.
 */
export function winRateOverTime(
  games: Game[],
  { deckKey, window = WIN_RATE_WINDOW }: { deckKey?: string; window?: number } = {},
): WinRatePoint[] {
  const ordered = finishedGames(games)
    .filter((game) => deckKey === undefined || deckKeyOf(game)[0] === deckKey)
    .sort((a, b) => a.playedAt.localeCompare(b.playedAt));
  const size = Math.max(1, Math.floor(window));
  let wins = 0;
  return ordered.map((game, i) => {
    if (game.result === 'win') wins += 1;
    const recent = ordered.slice(Math.max(0, i + 1 - size), i + 1);
    const recentWins = recent.filter((g) => g.result === 'win').length;
    return {
      index: i + 1,
      playedAt: game.playedAt,
      result: game.result ?? 'tie',
      cumulative: wins / (i + 1),
      rolling: recentWins / recent.length,
      rollingGames: recent.length,
    };
  });
}

/** Detección acertada: partidas en las que no se corrigió a mano el mazo propuesto. */
export function detectionAccuracy(games: Game[]): { checked: number; correct: number } {
  const checked = finishedGames(games).filter((game) => game.detectedArchetypeId !== null);
  return {
    checked: checked.length,
    correct: checked.filter((game) => game.detectedArchetypeId === game.archetypeId).length,
  };
}

export function formatPercent(value: number): string {
  return `${Math.round(value * 100)}%`;
}
