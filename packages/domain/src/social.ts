// Lo que comparten la API y la web sobre las relaciones entre cuentas.

import type { DeckCard, GameResult } from './types';
import type { Want } from './wants';

/** Qué es la otra persona para ti: nada, te ha mandado una solicitud, se la has mandado tú o amigos. */
export type Relation = 'none' | 'received' | 'sent' | 'friends';

export interface Person {
  username: string;
  relation: Relation;
}

/** Quién ve una parte de tu perfil. */
export const VISIBILITIES = ['private', 'friends', 'public'] as const;
export type Visibility = (typeof VISIBILITIES)[number];

/** Las partes del perfil que se pueden enseñar. Todas empiezan en privado. */
export const PROFILE_PARTS = ['history', 'replays', 'deck', 'wants'] as const;
export type ProfilePart = (typeof PROFILE_PARTS)[number];

export type Privacy = Record<ProfilePart, Visibility> & {
  /** Si los demás te pueden encontrar y mandarte solicitudes. */
  searchable: boolean;
};

export const DEFAULT_PRIVACY: Privacy = {
  searchable: true,
  history: 'private',
  deck: 'private',
  wants: 'private',
  replays: 'private',
};

/** Una partida del historial compartido: ni el nombre del rival, ni el log, ni las notas. */
export interface SharedGame {
  playedAt: string;
  result: GameResult | null;
  deckName: string;
  deckIcons: string[];
  /** El mazo rival, o null si no se sabe. */
  opponentDeck: { name: string; icons: string[] } | null;
  wentFirst: boolean | null;
  turns: number | null;
}

export interface SharedHistory {
  wins: number;
  losses: number;
  ties: number;
  /** Las últimas partidas terminadas (como mucho, SHARED_GAMES). */
  games: SharedGame[];
}

export interface SharedDeck {
  name: string;
  icons: string[];
  cards: Pick<DeckCard, 'count' | 'name' | 'set' | 'number' | 'category'>[];
}

export type SharedWant = Pick<Want, 'id' | 'quantity' | 'notes'>;

export const SHARED_GAMES = 50;

/** Una partida que otra persona deja ver jugada a jugada, sin su log. */
export interface SharedReplay extends SharedGame {
  id: string;
  /** De quién es: su nombre de usuario. */
  owner: string;
}

/** La misma con su log, donde el rival no sale por su nombre (ver shareableLog). */
export interface SharedReplayLog extends SharedReplay {
  log: string;
}

/**
 * El perfil de una cuenta tal como lo ve quien pregunta. Una parte que no se comparte llega como null,
 * igual que si no hubiera nada que enseñar.
 */
export interface PublicProfile {
  username: string;
  /** Qué eres para esa persona, `me` si es tu perfil o null si no has entrado. */
  relation: Relation | 'me' | null;
  history: SharedHistory | null;
  /** Las últimas partidas que se pueden ver jugada a jugada. */
  replays: SharedReplay[] | null;
  deck: SharedDeck | null;
  /** Las cartas que busca, las últimas primero. */
  wants: SharedWant[] | null;
}

/** Como quién mirar tu propio perfil. */
export type ProfileViewer = 'me' | 'friends' | 'public';

export interface People {
  friends: string[];
  received: string[];
  sent: string[];
  blocked: string[];
  privacy: Privacy;
}

/** Lo que se guarda de una cuenta aparte de sus datos de juego, para poder llevárselo. */
export interface AccountRecord {
  username: string;
  email: string;
  createdAt: string;
  sessions: { createdAt: string; expiresAt: string; userAgent: string | null }[];
  people: People;
}

/** Con menos letras la búsqueda sería una lista de todo el mundo. */
export const SEARCH_MIN = 2;
export const SEARCH_RESULTS = 20;
