// Perfiles: uno por cada persona con la que se juega (y otro para ti), por su nombre de TCG Live.
// Solo se guarda quién es; el récord, las rachas y el último mazo se sacan siempre de las partidas.

import { normalizeName } from './normalize';
import { finishedGames, overall, streaks, type Streaks, type WinRate } from './stats';
import type { Game, Profile } from './types';

/** La clave de un perfil: el nombre sin espacios en los bordes ni repetidos, y en minúsculas. */
export function profileId(username: string): string {
  return username.normalize('NFC').trim().replace(/\s+/g, ' ').toLowerCase();
}

export function newProfile(username: string, createdAt: string): Profile {
  return { id: profileId(username), username: username.trim().replace(/\s+/g, ' '), createdAt };
}

/**
 * Los perfiles que salen de las partidas: el tuyo y uno por cada rival distinto. Si un nombre sale
 * escrito de varias formas, se queda la de la partida más reciente.
 */
export function profilesFromGames(games: Game[], playerName: string, now: string): Profile[] {
  const profiles = new Map<string, Profile>();
  const add = (username: string, createdAt: string) => {
    const profile = newProfile(username, createdAt);
    if (profile.id === '') return;
    const known = profiles.get(profile.id);
    if (!known) profiles.set(profile.id, profile);
    else if (createdAt < known.createdAt) known.createdAt = createdAt;
  };
  const byDate = [...games].sort((a, b) => b.playedAt.localeCompare(a.playedAt));
  for (const game of byDate) add(game.opponentName, game.playedAt);
  add(playerName, byDate.at(-1)?.playedAt ?? now);
  return [...profiles.values()];
}

/** Las partidas de un perfil: todas si es el tuyo, y las jugadas contra él si es de otra persona. */
export function gamesOfProfile(games: Game[], id: string, isMe: boolean): Game[] {
  return isMe ? games : games.filter((game) => profileId(game.opponentName) === id);
}

export type LastDeck =
  | { kind: 'mine'; deckId: string | null; deckName: string; playedAt: string }
  | { kind: 'opponent'; archetypeId: string; playedAt: string };

/**
 * El último mazo del perfil. El tuyo es el de tu última partida; el de otra persona, el último que
 * le viste (se saltan las partidas en las que no se sabe su mazo).
 */
export function lastDeck(games: Game[], isMe: boolean): LastDeck | null {
  const byDate = [...games].sort((a, b) => b.playedAt.localeCompare(a.playedAt));
  if (isMe) {
    const game = byDate.find((g) => g.deckId !== null || g.deckName !== '');
    return game
      ? { kind: 'mine', deckId: game.deckId, deckName: game.deckName, playedAt: game.playedAt }
      : null;
  }
  const game = byDate.find((g) => g.archetypeId !== null);
  return game?.archetypeId
    ? { kind: 'opponent', archetypeId: game.archetypeId, playedAt: game.playedAt }
    : null;
}

export interface ProfileSummary {
  games: Game[];
  record: WinRate;
  streaks: Streaks;
  lastDeck: LastDeck | null;
  /** Fecha de la última partida, o null si no hay ninguna. */
  lastPlayedAt: string | null;
}

export function profileSummary(allGames: Game[], id: string, isMe: boolean): ProfileSummary {
  const games = gamesOfProfile(allGames, id, isMe).sort((a, b) =>
    b.playedAt.localeCompare(a.playedAt),
  );
  return {
    games,
    record: overall(games),
    streaks: streaks(finishedGames(games)),
    lastDeck: lastDeck(games, isMe),
    lastPlayedAt: games[0]?.playedAt ?? null,
  };
}

/** En la lista de perfiles salen las personas con al menos estas partidas (tú, siempre). */
export const MIN_GAMES_TO_LIST = 2;

/** Si un perfil sale en la lista: tú y tus amigos siempre; los demás, con MIN_GAMES_TO_LIST partidas. */
export function isListed(summary: ProfileSummary, isMe: boolean, isFriend = false): boolean {
  return isMe || isFriend || summary.games.length >= MIN_GAMES_TO_LIST;
}

/** Qué perfiles enseñar en la lista: todos los que salen, o solo los amigos. */
export type ProfileFilter = 'all' | 'friends';

export function isProfileFilter(value: unknown): value is ProfileFilter {
  return value === 'all' || value === 'friends';
}

/** Si un perfil cuenta como amigo: el tuyo no, aunque esté marcado. */
export function isFriendProfile(profile: Profile, isMe: boolean): boolean {
  return !isMe && Boolean(profile.isFriend);
}

/** Los perfiles de la lista según el filtro. Con «amigos» salen aunque solo hayas jugado una vez. */
export function visibleProfiles<
  T extends { profile: Profile; isMe: boolean; summary: ProfileSummary },
>(rows: T[], filter: ProfileFilter): T[] {
  return rows.filter(({ profile, isMe, summary }) => {
    const friend = isFriendProfile(profile, isMe);
    return filter === 'friends' ? friend : isListed(summary, isMe, friend);
  });
}

/** Una fila de la lista de perfiles. */
export interface ProfileRow {
  profile: Profile;
  isMe: boolean;
  summary: ProfileSummary;
}

/** Si el nombre de usuario contiene lo buscado, sin distinguir mayúsculas, tildes ni símbolos. */
export function matchesQuery(username: string, query: string): boolean {
  const wanted = normalizeName(query);
  return wanted === '' || normalizeName(username).includes(wanted);
}

/** Cómo ordenar la lista de perfiles. */
export type ProfileSort = 'recent' | 'games' | 'winRate' | 'name';

export const PROFILE_SORTS: readonly ProfileSort[] = ['recent', 'games', 'winRate', 'name'];

export function isProfileSort(value: unknown): value is ProfileSort {
  return PROFILE_SORTS.includes(value as ProfileSort);
}

export interface ProfileSearch {
  /** Texto escrito en el buscador; vacío, sin buscar. */
  query?: string;
  filter?: ProfileFilter;
  /** Solo las personas a las que les has visto este mazo rival (su id). */
  archetypeId?: string | null;
  sort?: ProfileSort;
}

/** Los mazos rivales que le has visto a un perfil, sin repetir. */
export function archetypesSeen(summary: ProfileSummary): Set<string> {
  return new Set(summary.games.flatMap((game) => (game.archetypeId ? [game.archetypeId] : [])));
}

function compareRows(sort: ProfileSort) {
  const byName = (a: ProfileRow, b: ProfileRow) =>
    a.profile.username.localeCompare(b.profile.username);
  return (a: ProfileRow, b: ProfileRow): number => {
    const mine = Number(b.isMe) - Number(a.isMe);
    if (mine !== 0) return mine;
    if (sort === 'games') return b.summary.games.length - a.summary.games.length || byName(a, b);
    if (sort === 'winRate') {
      // Sin partidas terminadas, al final.
      const rate = (row: ProfileRow) =>
        row.summary.record.games ? row.summary.record.winRate : -1;
      return rate(b) - rate(a) || b.summary.record.games - a.summary.record.games || byName(a, b);
    }
    if (sort === 'name') return byName(a, b);
    return (
      (b.summary.lastPlayedAt ?? '').localeCompare(a.summary.lastPlayedAt ?? '') || byName(a, b)
    );
  };
}

/**
 * Busca, filtra y ordena la lista de perfiles. Sin buscar, salen los de visibleProfiles; al buscar o
 * filtrar por mazo rival, también los ocultos (los de una sola partida), para encontrar a cualquiera. Tu perfil sale
 * siempre el primero si cumple la búsqueda.
 */
export function searchProfiles<T extends ProfileRow>(rows: T[], search: ProfileSearch = {}): T[] {
  const { query = '', filter = 'all', archetypeId = null, sort = 'recent' } = search;
  // Al buscar o filtrar por mazo rival se busca entre todos, también los ocultos.
  const searching = normalizeName(query) !== '' || archetypeId !== null;
  const base = searching
    ? rows.filter((row) => filter === 'all' || isFriendProfile(row.profile, row.isMe))
    : visibleProfiles(rows, filter);
  return (
    base
      .filter((row) => matchesQuery(row.profile.username, query))
      // El filtro de mazo rival es sobre las otras personas: tu perfil no sale.
      .filter(
        (row) =>
          archetypeId === null || (!row.isMe && archetypesSeen(row.summary).has(archetypeId)),
      )
      .sort(compareRows(sort))
  );
}
