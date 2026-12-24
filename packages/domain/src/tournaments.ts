// Modo torneo: las partidas de un torneo se ven aparte, pero siguen contando en las estadísticas.

import type { Archetype, Game, GameResult } from './types';

/** Qué partidas mirar: todas, solo las normales, solo las de torneo o las de un torneo concreto. */
export type GameScope = 'all' | 'casual' | 'tournaments' | { tournamentId: string };

export function isTournamentGame(game: Game): boolean {
  return Boolean(game.tournamentId);
}

export function gamesInScope(games: Game[], scope: GameScope): Game[] {
  if (scope === 'all') return games;
  if (scope === 'casual') return games.filter((game) => !isTournamentGame(game));
  if (scope === 'tournaments') return games.filter(isTournamentGame);
  return games.filter((game) => game.tournamentId === scope.tournamentId);
}

/** La ronda que toca en un torneo: una más que la última jugada, o la 1 si aún no hay partidas. */
export function nextRound(games: Game[], tournamentId: string): number {
  const rounds = games
    .filter((game) => game.tournamentId === tournamentId)
    .map((game) => game.round ?? 0);
  return rounds.length === 0 ? 1 : Math.max(...rounds) + 1;
}

/** Los valores de un <select> de ámbito: "all", "casual", "tournaments" o "t:<id>". */
export function scopeToValue(scope: GameScope): string {
  return typeof scope === 'string' ? scope : `t:${scope.tournamentId}`;
}

export function scopeFromValue(value: string): GameScope {
  if (value.startsWith('t:')) return { tournamentId: value.slice(2) };
  return value === 'casual' || value === 'tournaments' ? value : 'all';
}

/** Victorias, derrotas y empates. */
export interface TournamentRecord {
  wins: number;
  losses: number;
  ties: number;
}

/** Una ronda del torneo: en un Bo3, las partidas con el mismo número de ronda. */
export interface RoundSummary {
  /** Número de ronda, o null en las partidas sin ronda (cada una cuenta como una ronda). */
  round: number | null;
  /** El nombre del rival tal como se escribió, o '' si no se apuntó. */
  opponentName: string;
  /** El mazo rival más visto en la ronda, o null si no se sabe. */
  archetype: Archetype | null;
  /** Partidas terminadas de la ronda: en un Bo3, «2-1» son 2 victorias y 1 derrota. */
  games: TournamentRecord;
  /** Quién se llevó la ronda (más partidas ganadas); null si aún no hay partidas terminadas. */
  result: GameResult | null;
}

export interface TournamentSummary {
  rounds: RoundSummary[];
  /** Récord por rondas: un 2-1 en un Bo3 es una ronda ganada. */
  roundRecord: TournamentRecord;
  /** Récord por partidas, sin agrupar por rondas. */
  gameRecord: TournamentRecord;
  /** Los nombres de mis mazos usados, del más jugado al menos. */
  decks: string[];
}

function emptyRecord(): TournamentRecord {
  return { wins: 0, losses: 0, ties: 0 };
}

function add(record: TournamentRecord, result: GameResult) {
  if (result === 'win') record.wins += 1;
  else if (result === 'loss') record.losses += 1;
  else record.ties += 1;
}

/** Los elementos de una lista, del que más se repite al que menos (a igualdad, el primero visto). */
function byFrequency<T>(items: T[]): T[] {
  const counts = new Map<T, number>();
  for (const item of items) counts.set(item, (counts.get(item) ?? 0) + 1);
  return [...counts.keys()].sort((a, b) => (counts.get(b) ?? 0) - (counts.get(a) ?? 0));
}

/**
 * Resumen de un torneo a partir de sus partidas: las rondas (agrupando las partidas de un Bo3 por su
 * número de ronda), el récord por rondas y por partidas, y mis mazos. Las partidas en curso salen en
 * su ronda pero no cuentan en ningún récord.
 */
export function tournamentSummary(games: Game[], archetypes: Archetype[]): TournamentSummary {
  const archetypeById = new Map(archetypes.map((a) => [a.id, a]));
  const ordered = [...games].sort(
    (a, b) =>
      (a.round ?? Number.MAX_SAFE_INTEGER) - (b.round ?? Number.MAX_SAFE_INTEGER) ||
      a.playedAt.localeCompare(b.playedAt),
  );
  const groups: Game[][] = [];
  const byRound = new Map<number, Game[]>();
  for (const game of ordered) {
    if (game.round == null) {
      groups.push([game]);
      continue;
    }
    let group = byRound.get(game.round);
    if (!group) {
      group = [];
      byRound.set(game.round, group);
      groups.push(group);
    }
    group.push(game);
  }

  const roundRecord = emptyRecord();
  const gameRecord = emptyRecord();
  const rounds = groups.map((group): RoundSummary => {
    const record = emptyRecord();
    for (const game of group) {
      if (game.status !== 'finished' || game.result === null) continue;
      add(record, game.result);
      add(gameRecord, game.result);
    }
    const played = record.wins + record.losses + record.ties;
    const result: GameResult | null =
      played === 0
        ? null
        : record.wins > record.losses
          ? 'win'
          : record.wins < record.losses
            ? 'loss'
            : 'tie';
    if (result) add(roundRecord, result);
    const [archetypeId] = byFrequency(
      group.map((g) => g.archetypeId).filter((id): id is string => !!id && archetypeById.has(id)),
    );
    return {
      round: group[0]?.round ?? null,
      opponentName: group.map((g) => g.opponentName.trim()).find(Boolean) ?? '',
      archetype: archetypeId ? (archetypeById.get(archetypeId) ?? null) : null,
      games: record,
      result,
    };
  });

  return {
    rounds,
    roundRecord,
    gameRecord,
    decks: byFrequency(ordered.map((g) => g.deckName.trim()).filter(Boolean)),
  };
}

/** «2-1» o, con empates, «1-1-1». */
export function formatRecord(record: TournamentRecord): string {
  return `${record.wins}-${record.losses}${record.ties ? `-${record.ties}` : ''}`;
}
